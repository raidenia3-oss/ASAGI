# Referencia para Kilo — Tripo3D (generador de modelos 3D por IA)

- Herramienta: https://studio.tripo3d.ai  (Daniel la mandó el 7-dic-2026)
- Código de invitación de Daniel: **ERYEZT** (da créditos gratis al registrarse).

## Qué es
Tripo3D genera **modelos 3D por IA**: le das un texto o una imagen y te devuelve una malla 3D
(con textura) lista para usar en motores de juego como Unity/Blender. Tiene plan gratuito con créditos.

## Para qué podría servir al avatar de ASAGI/ARIA
- Generar una **base 3D del avatar anime** (cuerpo/cabeza) a partir de un dibujo o descripción,
  y de ahí texturizarlo/animarlo. Es justo el tipo de insumo 3D que Kilo necesita.
- Flujo posible: diseño 2D del avatar → Tripo3D (imagen→3D) → malla → ajustes/rig → animación.

## Aviso de peso (REGLA FIJA)
- **3D NO va en el celular (4 GB RAM).** Si se usa un modelo 3D, es solo para **ARIA en la PC**
  (PyQt), y aun así evaluando peso. En ASAGI el avatar se queda en 2D canvas ligero.
- Claude no toca el diseño del avatar; solo deja esta referencia para que Kilo la use.

## Estado
- Pendiente de Kilo. Tripo3D es una opción para crear el modelo 3D; evaluar si conviene frente a
  mantener el avatar 2D (más liviano) del lado del celular.
