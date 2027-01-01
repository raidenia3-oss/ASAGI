# -*- coding: utf-8 -*-
"""ARIA Computer Use — opera cualquier app/sitio leyendo el arbol de accesibilidad.

Patron agent-desktop (Vercel) + SideKick: en vez de capturas de pantalla/pixel matching,
lee el arbol de accesibilidad del SO o del navegador y devuelve refs para cada elemento
accionable. El agente hace click/type sobre el ref, re-lee y repite. Sin screenshots.

Modos:
  - web: usa Playwright accessibility snapshot (page.accessibility.snapshot())
  - desktop: usa PowerShell + System.Windows.Automation (UIA) para listar ventanas/elementos
Todo stdlib + Playwright (ya aprobado). Sin servidores, sin puertos.
"""
import os
import json
import time
import subprocess
import sys

_DIR = os.path.dirname(os.path.abspath(__file__))


def _web_snapshot(page):
    """Playwright page -> lista de elementos accionables con ref."""
    try:
        snap = page.accessibility.snapshot()
    except Exception as exc:
        return {"status": "error", "error": str(exc)}
    out = []

    def walk(node, depth=0):
        if not node:
            return
        role = node.get("role", "")
        name = node.get("name", "")
        if role in ("button", "link", "textbox", "combobox", "checkbox", "radio",
                    "menuitem", "tab", "treeitem", "listitem") or name:
            out.append({"ref": node.get("ref") or "n%d" % len(out),
                        "role": role, "name": name, "depth": depth,
                        "value": node.get("value", "")})
        for c in node.get("children", []) or []:
            walk(c, depth + 1)

    walk(snap)
    return {"status": "ok", "elements": out, "count": len(out)}


def _web_click(page, ref_or_text):
    """Click por texto o por ref (busca el elemento)."""
    try:
        if isinstance(ref_or_text, str) and ref_or_text.startswith("n"):
            # buscar por nombre aproximado
            pass
        # intentar por texto visible
        loc = page.get_by_text(ref_or_text, exact=False).first
        loc.click(timeout=5000)
        return {"status": "ok", "clicked": ref_or_text}
    except Exception as exc:
        try:
            page.click('text=%s' % ref_or_text, timeout=5000)
            return {"status": "ok", "clicked": ref_or_text}
        except Exception as exc2:
            return {"status": "error", "error": str(exc2)}


def _web_type(page, text, target=None):
    """Escribe texto en un campo (por placeholder/label o foco actual)."""
    try:
        if target:
            loc = page.get_by_placeholder(target).first
            loc.fill(text, timeout=5000)
        else:
            page.keyboard.type(text)
        return {"status": "ok", "typed": text}
    except Exception as exc:
        try:
            page.keyboard.type(text)
            return {"status": "ok", "typed": text}
        except Exception as exc2:
            return {"status": "error", "error": str(exc2)}


def _desktop_list_windows():
    """Lista ventanas visibles via PowerShell + UIA."""
    ps = r'''
Add-Type -AssemblyName UIAutomationClient
$root = [System.Windows.Automation.AutomationElement]::RootElement
$cond = [System.Windows.Automation.PropertyCondition]::new([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::Window)
$wins = $root.FindAll([System.Windows.Automation.TreeScope]::Children, $cond)
$out = @()
foreach ($w in $wins) {
    $name = $w.Current.Name
    if ($name) { $out += @{name=$name; handle=$w.Current.NativeWindowHandle} }
}
$out | ConvertTo-Json -Compress
'''
    try:
        r = subprocess.run(["powershell", "-NoProfile", "-Command", ps],
                           capture_output=True, text=True, timeout=15)
        data = json.loads(r.stdout.strip() or "[]")
        if isinstance(data, dict):
            data = [data]
        return {"status": "ok", "windows": data}
    except Exception as exc:
        return {"status": "error", "error": str(exc)}


def _desktop_elements(window_name=None, max_depth=3):
    """Lista elementos accionables de una ventana (o del escritorio)."""
    filtro = ""
    if window_name:
        filtro = "$target = $wins | Where-Object { $_.Current.Name -like '*%s*' } | Select-Object -First 1;" % window_name.replace("'", "")
    ps = r'''
Add-Type -AssemblyName UIAutomationClient
$root = [System.Windows.Automation.AutomationElement]::RootElement
$cond = [System.Windows.Automation.PropertyCondition]::new([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::Window)
$wins = $root.FindAll([System.Windows.Automation.TreeScope]::Children, $cond)
{filtro}
if ($target) {{ $root = $target }}
$walker = [System.Windows.Automation.TreeWalker]::ControlViewWalker
$stack = @(@{{el=$root; depth=0}})
$out = @()
while ($stack.Count -gt 0) {{
    $cur = $stack[-1]; $stack = $stack[0..($stack.Count-2)]
    $el = $cur.el; $d = $cur.depth
    if ($d -gt {maxd}) {{ continue }}
    $ct = $el.Current.ControlType.ProgrammaticName
    $nm = $el.Current.Name
    if ($ct -match "Button|Edit|Hyperlink|MenuItem|TabItem|ListItem|CheckBox|RadioButton|ComboBox" -and $nm) {{
        $out += @{{role=$ct; name=$nm; depth=$d}}
    }}
    try {{
        $child = $walker.GetFirstChild($el)
        while ($child) {{
            $stack += @{{el=$child; depth=($d+1)}}
            $child = $walker.GetNextSibling($child)
        }}
    }} catch {{}}
}}
$out | Select-Object -First 200 | ConvertTo-Json -Compress
'''.format(filtro=filtro, maxd=max_depth)
    try:
        r = subprocess.run(["powershell", "-NoProfile", "-Command", ps],
                           capture_output=True, text=True, timeout=30)
        data = json.loads(r.stdout.strip() or "[]")
        if isinstance(data, dict):
            data = [data]
        return {"status": "ok", "elements": data, "count": len(data)}
    except Exception as exc:
        return {"status": "error", "error": str(exc)}


def manejar(t):
    n = (t or "").strip().lower()
    if n in ("ventanas", "lista ventanas", "que ventanas tengo", "ventanas abiertas"):
        return ("ventanas",)
    if n.startswith("elementos "):
        return ("elementos", n[len("elementos "):].strip())
    if n.startswith("click "):
        return ("click", n[len("click "):].strip())
    if n.startswith("escribe "):
        return ("escribe", n[len("escribe "):].strip())
    return None


if __name__ == "__main__":
    print("Ventanas:", _desktop_list_windows())
    print("Elementos Explorer:", _desktop_elements("Explorador", 2))
