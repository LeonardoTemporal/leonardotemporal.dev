# leonardotemporal.dev

Mi portafolio, en español e inglés: **[leonardotemporal.dev](https://leonardotemporal.dev)** · [Read in English](README.md)

[![La portada del sitio: mi nombre sobre una onda de puntos](portfolio/public/share.png)](https://leonardotemporal.dev)

Entrené un clasificador que lee la descripción de un producto y predice su categoría del SAT. La portada dibuja su prueba de laboratorio: cada uno de los 5,277 puntos es un producto. El interruptor pasa los casos dudosos a una persona y la onda se divide en dos para mostrar qué resuelve el modelo y qué entrega.

## Qué contiene

- **Astro 7, compilado a archivos estáticos.** Preact solo mueve las piezas interactivas.
- **La portada usa WebGL2**, con un dibujo 2D para los navegadores que no lo admiten. Los puntos se apartan bajo el cursor.
- **Una página por proyecto destacado**, con un dibujo que acompaña el paso que se está leyendo.
- **Funciona sin los extras:** con menos movimiento, sin scripts o solo con teclado se llega al mismo contenido.
- **Un solo diseño de 320 a 3440 píxeles**, en tema claro y oscuro.

| Carpeta | Contenido |
|---|---|
| `portfolio/src` | Páginas, dibujos y estilos |
| `portfolio/src/scripts` | Los puntos, el cambio de tema y los dibujos paso a paso |
| `specs/portafolio` | Lo que el sitio debe hacer, un requisito numerado por línea |
| `tests` | Pruebas en navegador; cada una nombra el requisito que cubre |
| `tools` | El control de publicación y la imagen para redes |

## Cómo se comprueba

Las pruebas manejan un Chrome real con Playwright. Leen los píxeles de la portada, recorren el sitio con el teclado y revisan la accesibilidad con axe.

Antes de cada publicación, `tools/distribution.mjs` recorre los archivos compilados. Se detiene si encuentra un archivo que no está en la lista, un contacto que no es el mío, un enlace a una dirección desconocida, una palabra privada o datos ocultos en la imagen.

## Cómo ejecutarlo

Hacen falta Node 24 y pnpm 11.

```sh
pnpm install
mkdir profile
echo tu@ejemplo.com > profile/work-email.local.txt
pnpm dev
```

El sitio toma de ese archivo la dirección de contacto. Las pruebas y el control de publicación comparan el sitio con mis CV y con una lista privada de palabras, así que solo se ejecutan en mi equipo.

## Créditos

- Tres componentes vienen de [React Bits](https://reactbits.dev), con [su licencia](portfolio/src/reactbits/LICENSE.md).
- La tipografía es [Archivo](https://github.com/Omnibus-Type/Archivo), con [licencia SIL Open Font](portfolio/src/fonts/LICENSE).
- El cambio de tema sigue un patrón de rudrodip (theme-toggle-effect, MIT).

El resto del código está aquí para leerse. Mis textos, mi nombre y mis CV no tienen licencia de reutilización.
