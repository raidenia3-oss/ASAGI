import asyncio
import json
import sys
import websockets

sys.stdout.reconfigure(encoding='utf-8')

WS_URL = sys.argv[1] if len(sys.argv) > 1 else 'ws://localhost:9222/devtools/page/89075914AD08B9C17443BF416D662D6A'

message_id = 0
pending = {}

async def send(ws, method, params=None, timeout_ms=10000):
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
    except websockets.ConnectionClosed:
        print("WebSocket cerrado")

async def main():
    print(f"Conectando a {WS_URL}...")
    try:
        async with websockets.connect(WS_URL, close_timeout=5) as ws:
            print("Conectado a CDP")
            listen_task = asyncio.create_task(listener(ws))

            await send(ws, "Page.enable")
            await send(ws, "Runtime.enable")
            await send(ws, "Console.enable")
            await send(ws, "DOM.enable")

            # 1. Verificar header "NV 1 · SEMILLA"
            print("\n=== TEST 1: Header NV 1 · SEMILLA ===")
            r = await send(ws, "Runtime.evaluate", {
                "expression": "(() => { const h = document.querySelector('header') || document.querySelector('[class*=\"header\"]') || document.querySelector('.semilla'); return h ? h.textContent : 'No header encontrado'; })()",
                "returnByValue": True
            })
            print("Header:", r.get("result", {}).get("value", "N/A"))

            # 2. Buscar input de chat y enviar mensaje
            print("\n=== TEST 2: Chat ===")
            r = await send(ws, "Runtime.evaluate", {
                "expression": "(() => { const input = document.querySelector('input') || document.querySelector('textarea'); return input ? { found: true, placeholder: input.placeholder, id: input.id } : { found: false }; })()",
                "returnByValue": True
            })
            print("Input de chat:", json.dumps(r.get("result", {}).get("value", {})))

            # Escribir en el input si existe
            await send(ws, "Runtime.evaluate", {
                "expression": "(() => { const input = document.querySelector('input') || document.querySelector('textarea'); if (input) { input.value = 'hola'; input.dispatchEvent(new Event('input', { bubbles: true })); return 'Texto escrito'; } return 'No hay input'; })()",
                "returnByValue": True
            })

            # 3. Test explorar
            print("\n=== TEST 3: Explorar ===")
            r = await send(ws, "Runtime.evaluate", {
                "expression": "(() => { return typeof window.explorar !== 'undefined' ? 'explorar existe' : 'explorar no existe en window'; })()",
                "returnByValue": True
            })
            print("explorar:", r.get("result", {}).get("value", "N/A"))

            # 4. Test proactivo
            print("\n=== TEST 4: Proactivo ===")
            r = await send(ws, "Runtime.evaluate", {
                "expression": "(() => { return typeof window.proactivo !== 'undefined' ? 'proactivo existe' : 'proactivo no existe en window'; })()",
                "returnByValue": True
            })
            print("proactivo:", r.get("result", {}).get("value", "N/A"))

            # 5. Verificar errores de consola acumulados
            print("\n=== TEST 5: Sin errores de consola ===")
            print("Esperando 10 segundos para capturar errores...")
            await asyncio.sleep(10)

            listen_task.cancel()
            print("\n=== TODOS LOS TESTS COMPLETADOS ===")
    except Exception as e:
        print(f"Error: {e}")
        sys.exit(1)

asyncio.run(main())
