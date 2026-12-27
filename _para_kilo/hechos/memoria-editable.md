<!-- piloto: nube -->
# TAREA: "Lo que ASAGI sabe de ti" — memoria editable y a la vista

## Objetivo
Daniel puede VER, EDITAR y BORRAR lo que ASAGI recuerda de él. Es la bandera de privacidad de las apps compañeras (Rin/Nari): control total y nada oculto.

## Archivos a tocar
- (módulo JS nuevo) `memoria-panel.js` → registrarlo en index.html, scripts/build-web.mjs y sw.js (subir CACHE_NAME).
- Lee de lo que ya existe: `bandeja.js` (segundo cerebro), `conocimiento.js` (ingesta), `vinculo.js`, `persona.js`. No dupliques almacenes: muestra los que ya hay.

## Qué hacer
1. Un panel (abrible desde Ajustes/Centro) que lista lo que ASAGI sabe: entradas de bandeja, conocimiento ingerido, nivel de vínculo.
2. Cada entrada con botón "borrar" (con confirmación en la propia UI, sin alert()). Botón "borrar todo lo que sabes de mí" = reset de esos almacenes + vinculo.reset().
3. Editar una entrada de texto in situ y guardar.

## Reglas
Paleta fija (sin cian), 12 h. Nada sale del celular. RAM mínima.

## Criterios de aceptación
- [ ] `node scripts/pruebas.mjs` pasa (añade pruebas de las funciones puras: listar/borrar/editar sobre un estado de ejemplo).
- [ ] Borrar de verdad quita la entrada del almacén real.
## Cómo verificar
`node scripts/pruebas.mjs` · `node scripts/build-web.mjs`
