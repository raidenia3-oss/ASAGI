import asyncio
import json
import sys
import websockets

WS_URL = sys.argv[1] if len(sys.argv) > 1 else 'ws://localhost:9222/devtools/page/E814561708B4161C1D5B7C7E43B164CF'

message_id = 0
pending = {}

async def send(ws, method, params=None, timeout_ms=5000):
    global message_id
    message_id += 1
    mid = message_id
    loop = asyncio.get_event_loop()
    future = loop.create_future()
    pending[mid] = future

    msg = {"id": mid, "method": method}
    if params:
        msg["params"] = params

    await ws.send(json.dumps(msg))

    try:
        result = await asyncio.wait_for(future, timeout=timeout_ms / 1000)
        return result
    except asyncio.TimeoutError:
        pending.pop(mid, None)
        raise Exception(f"Timeout esperando respuesta para {method}")
    finally:
        pending.pop(mid, None)

async def listener(ws):
    try:
        async for msg in ws:
            try:
                data = json.loads(msg)
            except:
                continue
            if "id" in data and data["id"] in pending:
                fut = pending.pop(data["id"])
                if not fut.done():
                    if "error" in data:
                        fut.set_exception(Exception(data["error"]))
                    else:
                        fut.set_result(data.get("result"))
            elif "method" in data:
                m = data["method"]
                p = data.get("params", {})
                if m == "Runtime.consoleAPICalled":
                    args = p.get("args") or []
                    text = " ".join(str(a.get("value", a.get("description", ""))) for a in args)
                    print(f"[CONSOLA {p.get('type', '?')}] {text}")
                elif m == "Page.javascriptDialogOpening":
                    print(f"[DIÁLOGO] {p.get('message', '')}")
    except websockets.ConnectionClosed:
        print("WebSocket cerrado")

async def main():
    print(f"Conectando a {WS_URL}...")
    try:
        async with websockets.connect(WS_URL, close_timeout=5) as ws:
            print("Conectado a CDP")

            listen_task = asyncio.create_task(listener(ws))

            await send(ws, "Page.enable")
            print("Page habilitado")
            await send(ws, "Runtime.enable")
            print("Runtime habilitado")
            await send(ws, "Console.enable")
            print("Console habilitado")
            await send(ws, "DOM.enable")
            print("DOM habilitado")
            await send(ws, "Network.enable")
            print("Network habilitado")

            result = await send(ws, "Runtime.evaluate", {
                "expression": """
                    (() => {
                        const info = {};
                        info.url = window.location.href;
                        info.title = document.title;
                        info.userAgent = navigator.userAgent;
                        info.hasTareaDecir = typeof window.tareaDecir !== 'undefined';
                        info.hasDecir = typeof window.decir !== 'undefined';
                        info.hasAppendMessage = typeof window.appendMessage !== 'undefined';
                        info.hasProactivo = typeof window.proactivo !== 'undefined';
                        info.hasExplorar = typeof window.explorar !== 'undefined';
                        return info;
                    })()
                """,
                "returnByValue": True
            }, timeout_ms=10000)
            val = result.get("result", {}).get("value", {})
            print("Estado de la página:", json.dumps(val, indent=2))

            await send(ws, "Page.navigate", {"url": "https://localhost/"})
            print("Navegando a https://localhost/")

            print("Esperando 15 segundos para capturar eventos...")
            await asyncio.sleep(15)

            listen_task.cancel()
            print("Finalizado.")
    except Exception as e:
        print(f"Error: {e}")
        sys.exit(1)

asyncio.run(main())
