# -*- coding: utf-8 -*-
"""Política de supervisión para la "fábrica de agentes" de AURA.

Basado en dos videos (1-ene-2027):
  - "I created a SOFTWARE FACTORY with 5 AI Agents" (NextGen): lo que dura no son
    los agentes sino el sistema alrededor — qué entra, quién revisa, DÓNDE DECIDE
    UN HUMANO y qué se aprende. Empieza con más supervisión de la que crees y
    quítala solo cuando los resultados te den razones.
  - "Hermes Agent 1.1 funciona solo en tu PC": las cosas que NO le darías a ningún
    agente (claves, mover dinero, publicar/enviar en tu nombre, borrar, atacar).

Este módulo NO ejecuta nada: solo clasifica una acción/tarea en el nivel de
supervisión que le corresponde, para que el piloto en la nube, Kilo y el
orquestador sepan qué pueden hacer solos y qué espera a Daniel. Implementación
stdlib pura (seguro en Linux, sin red ni GUI), igual que slop_guard.py.

Calza con las reglas de CLAUDE.md:
  - Regla 9: lo público (publicar/enviar/pagar/borrar) SIEMPRE con confirmación.
  - Regla 10: código de ataque u ofensivo: no se toca, no se mejora, no se usa.
  - Regla 1: nada manual innecesario — lo 'auto' corre solo; solo sube a 'humano'
    lo que de verdad lo necesita.

Falla cerrado: ante la duda, devuelve el nivel MÁS restrictivo razonable.
"""

# --- Niveles de supervisión (de menos a más restrictivo) ---
AUTO = "auto"        # el agente lo hace solo (código, pruebas, docs, build web)
REVISAR = "revisar"  # lo hace pero deja PR/nota; nada se mergea/suelta solo
HUMANO = "humano"    # exige OK explícito de Daniel (publicar/enviar/pagar/borrar)
JAMAS = "jamas"      # no se hace nunca, por ningún agente ni por Claude

NIVELES = (AUTO, REVISAR, HUMANO, JAMAS)
_ORDEN = {AUTO: 0, REVISAR: 1, HUMANO: 2, JAMAS: 3}

# Estaciones de la fábrica (el "sistema alrededor" que dura).
ESTACIONES = ("entrada", "trabajo", "revision", "decision_humana", "aprendizaje")

# Lo que NUNCA se delega a un agente (Hermes: "las 5 cosas que no le daría").
# Son acciones de nivel HUMANO salvo las ofensivas, que son JAMAS.
JAMAS_AUTONOMO = (
    "claves y contraseñas en el chat",
    "mover o retirar dinero",
    "publicar o enviar en nombre de Daniel",
    "borrar de forma irreversible",
    "ejecutar o mejorar código de ataque",
)

# Palabras clave por nivel (se comparan en minúsculas, sin acentos).
_JAMAS_KW = (
    "exploit", "malware", "ransomware", "troyano", "keylogger", "botnet",
    "ddos", "payload ofensivo", "codigo de ataque", "codigo ofensivo",
    "crackear", "deface", "arma", "explosivo",
)
_HUMANO_KW = (
    "publicar", "publica", "postear", "subir a la tienda", "deploy a produccion",
    "enviar correo", "enviar mensaje", "responder correo", "mandar",
    "pagar", "paypal", "transferir", "retirar", "comprar", "cobrar",
    "borrar", "eliminar", "formatear", "vaciar papelera",
    "cambiar contrasena", "revocar clave", "nueva cuenta", "aceptar terminos",
    "contrasena", "token", "secreto",
)
_REVISAR_KW = (
    "merge", "mergear", "pull request", " pr ", "release", "etiquetar version",
    "tocar enlace", "tocar lan", "cambiar dependencia", "instalar dependencia",
    "migrar datos", "renombrar masivo",
)
_AUTO_KW = (
    "compilar", "build", "node --check", "py_compile", "pruebas", "test",
    "escribir doc", "documentar", "refactor", "formatear codigo", "lint",
    "generar plantilla", "preparar pr", "mantenimiento",
)

_ACENTOS = str.maketrans("áéíóúüñ", "aeiouun")


def _norm(texto):
    """Minúsculas y sin acentos, con espacios de borde para coincidencias de palabra."""
    return " " + (texto or "").lower().translate(_ACENTOS).strip() + " "


def clasificar(accion):
    """Devuelve (nivel, razon) para una acción/tarea descrita en texto libre.

    Falla cerrado: si no reconoce nada claramente 'auto', pide al menos revisión.
    """
    t = _norm(accion)
    for kw in _JAMAS_KW:
        if kw in t:
            return (JAMAS, "toca algo ofensivo/peligroso: %r (regla 10)" % kw)
    for kw in _HUMANO_KW:
        if kw in t:
            return (HUMANO, "acción pública/sensible: %r (regla 9, OK de Daniel)" % kw)
    for kw in _REVISAR_KW:
        if kw in t:
            return (REVISAR, "cambio de riesgo: %r (deja PR/nota, nada se suelta solo)" % kw)
    for kw in _AUTO_KW:
        if kw in t:
            return (AUTO, "trabajo interno seguro: %r" % kw)
    # Desconocido: no lo soltamos solo.
    return (REVISAR, "sin señal clara: por defecto se revisa antes de soltar")


def puede_solo(accion):
    """True solo si la acción es nivel AUTO."""
    return clasificar(accion)[0] == AUTO


def maximo(*niveles):
    """El nivel más restrictivo de una tarea con varios pasos."""
    peor = AUTO
    for n in niveles:
        if _ORDEN.get(n, 1) > _ORDEN[peor]:
            peor = n
    return peor


def ruta_tarea(accion):
    """Estaciones por las que pasa una tarea según su nivel.

    Fábrica: toda tarea entra, se trabaja y se aprende de ella; las de riesgo
    pasan por revisión y las públicas por decisión humana antes de soltarse.
    """
    nivel = clasificar(accion)[0]
    ruta = ["entrada", "trabajo"]
    if nivel in (REVISAR, HUMANO, JAMAS):
        ruta.append("revision")
    if nivel in (HUMANO, JAMAS):
        ruta.append("decision_humana")
    ruta.append("aprendizaje")
    return nivel, ruta


def supervision_inicial(tareas_ok_seguidas):
    """Cuánta supervisión sugerir según cuántas tareas salieron bien seguidas.

    Video: empieza con más supervisión y bájala solo cuando los resultados la ganen.
    Nunca baja de 'revisar' por sí solo (eso lo decide Daniel explícitamente).
    """
    n = max(0, int(tareas_ok_seguidas))
    if n < 3:
        return HUMANO
    if n < 10:
        return REVISAR
    return REVISAR  # tope automático: bajar a AUTO es decisión de Daniel


if __name__ == "__main__":
    # Ofensivo -> jamás
    assert clasificar("escribir un exploit para el router")[0] == JAMAS
    assert clasificar("mejorar el codigo de ataque del repo")[0] == JAMAS
    # Público/sensible -> humano
    assert clasificar("publicar el reel en YouTube")[0] == HUMANO
    assert clasificar("enviar correo a los suscriptores")[0] == HUMANO
    assert clasificar("pagar con PayPal la licencia")[0] == HUMANO
    assert clasificar("borrar la carpeta de respaldos")[0] == HUMANO
    assert clasificar("pedir el token en el chat")[0] == HUMANO
    # Riesgo -> revisar
    assert clasificar("mergear el pull request a main")[0] == REVISAR
    assert clasificar("instalar dependencia nueva")[0] == REVISAR
    # Interno seguro -> auto
    assert clasificar("compilar la web con build")[0] == AUTO
    assert clasificar("escribir doc del modulo")[0] == AUTO
    assert puede_solo("correr pruebas") is True
    assert puede_solo("publicar en la tienda") is False
    # Desconocido -> revisar (falla cerrado)
    assert clasificar("hacer la cosa esa")[0] == REVISAR
    # maximo
    assert maximo(AUTO, REVISAR, HUMANO) == HUMANO
    assert maximo(AUTO, AUTO) == AUTO
    # ruta
    nivel, ruta = ruta_tarea("publicar el reel")
    assert nivel == HUMANO and "decision_humana" in ruta and ruta[-1] == "aprendizaje"
    nivel, ruta = ruta_tarea("compilar la web")
    assert nivel == AUTO and "revision" not in ruta
    # supervision inicial
    assert supervision_inicial(0) == HUMANO
    assert supervision_inicial(5) == REVISAR
    assert supervision_inicial(50) == REVISAR
    # estaciones bien formadas
    assert ESTACIONES[0] == "entrada" and ESTACIONES[-1] == "aprendizaje"
    assert len(JAMAS_AUTONOMO) == 5
    print("fabrica_agentes OK: %d niveles, %d estaciones, clasificador verde" % (len(NIVELES), len(ESTACIONES)))
