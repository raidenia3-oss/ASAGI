import asyncio
import json
import sys
import websockets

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

            # Buscar todos los inputs y botones
            print("\n=== EXPLORACIÓN DOM ===")
            r = await send(ws, "Runtime.evaluate", {
                "expression": "(() => { const inputs = Array.from(document.querySelectorAll('input, textarea')).map(i => ({ tag: i.tagName, type: i.type, id: i.id, placeholder: i.placeholder, className: i.className })); const buttons = Array.from(document.querySelectorAll('button')).map(b => ({ text: b.textContent.trim().substring(0, 50), id: b.id, className: b.className })); return { inputs, buttons }; })()",
                "returnByValue": True
            })
            val = r.get("result", {}).get("value", {})
            print("Inputs:", json.dumps(val.get("inputs", [])))
            print("Botones:", json.dumps(val.get("buttons", [])))

            # 10 segundos para errores de consola
            print("\nEsperando 10 segundos para capturar errores de consola...")
            await asyncio.sleep(10)

            listen_task.cancel()
            print("\n=== TEST COMPLETADO ===")
    except Exception as e:
        print(f"Error: {e}")
        sys.exit(1)

asyncio.run(main())
