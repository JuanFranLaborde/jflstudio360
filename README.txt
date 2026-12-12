JFL Studio 360 — Sitio V9 · Órbita
"Mirá tu marca desde todos los ángulos."

El sitio traduce a la web la dirección de arte Órbita (Feed JFL Orbita,
"00 Direccion de arte.md"), para que la web y las redes se vean como una sola marca.

Reglas aplicadas:
- Tres superficies: papel (#FBF3E3), crema (#F5E8D0) y tinta (#151338).
- Navy #1D2252 para el texto. Coral #E8614A: un solo gesto por placa.
- Archivo en tres anchos: extra condensado para la palabra monumental, normal
  para el texto y expandido para titulares. EB Garamond itálica como segunda voz.
- La palabra va atrás, el sujeto recortado adelante y la órbita pasa por detrás
  y vuelve por delante.
- Voz en plural: "Escribinos", "Contanos".

Logo: versión geométrica 2026. En el header va solo "JFL" (a ese tamaño
"Studio 360" no se lee); la versión completa va en el pie y en la imagen para
compartir. Los cuatro archivos están en assets/logo/.

Pantalla de carga:
- Aparece al entrar al sitio o recargar, nunca al pasar de una página a otra.
- La órbita avanza con lo que de verdad falta cargar (tipografías, imágenes y
  objeto 3D). Se completa en 1,5 s si todo carga rápido y
  nunca espera más de 5,5 s.
- Al cerrarse, el logo viaja al header y la órbita se abre hasta rodear el
  producto. La portada después queda quieta: el objeto gira solo si lo arrastran.
- Con "reducir movimiento" activado en el sistema no se muestra.

Páginas:
- index.html      Portada con el puesto Fluente en 3D, las cuatro disciplinas,
                  Del boceto al objeto, trabajos (carrusel), principios y cierre.
- servicios.html  Identidad, Producto, Web y Contenido, y el proceso en seis
                  etapas que completan 360°.
- producto.html   Diseño industrial: DELTA, Fluente, MAREA y LAVIN con medidas,
                  planos, despiece y visor 3D. Enlaces directos: #delta, #fluente,
                  #marea, #lavin.
- trabajos.html   Proyectos con filtros (acepta ?f=producto) y los perfiles de
                  Instagram de APEK y Logistic Point.
- estudio.html    El estudio, formación, el rediseño propio, color y tipografía.
- contacto.html   Formulario que arma el mail listo para enviar.

Archivos:
- styles.css   Sistema completo: tokens, componentes y responsive.
- script.js    Pantalla de carga, tema papel/tinta, menú, órbitas, proceso, carrusel, filtros, visor
               de publicaciones y formulario.
- objeto.js    Visor 3D propio (WebGL, sin librerías). Si el navegador no tiene
               WebGL queda la imagen fija.
- assets/3d/fluente.bin       Malla del puesto Fluente, optimizada para web.
- assets/planos/              Planos en SVG y PNG. Toman el color de la sección.
- assets/img/orbita/          Recortes en duotono cálido.
- assets/img/producto/        Fotos, renders y bocetos de los proyectos.

Para cambiar algo:
- Al modificar styles.css, script.js u objeto.js, subir el número de "?v=10" en
  los HTML para que nadie vea la versión vieja guardada en el navegador.
- package.json y package-lock.json quedaron de la V7 y se pueden borrar.

Sitio estático, sin build. Listo para Netlify (publish = ".") y Vercel.
