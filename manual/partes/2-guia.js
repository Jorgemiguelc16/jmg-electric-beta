/* MANUAL · Parte I: guía para quien abre la plataforma por primera vez.
   Cada paso dice qué hacer, qué se verá y qué revisar si no sale. Las capturas (img/g-*.png) las toma
   «npm run manual-capturas» con la vivienda de manual/plano-ejemplo.dxf, y sus números rojos son los del texto. */

B+=parte("I","Guía para empezar","Para quien abre la plataforma por primera vez. Diseñará una casa completa, desde el plano vacío hasta la lámina en PDF y la memoria en Excel, siguiendo un paso después de otro.");

B+=cap("Antes de empezar");
B+=sub("Qué va a lograr");
B+=`<p>Al terminar esta guía tendrá el proyecto eléctrico de una casa de un piso: los focos, los interruptores y los tomacorrientes dibujados sobre el plano, los cables e interruptores calculados según el Código Nacional de Electricidad, la lámina para imprimir y la memoria de cálculo. La primera vez toma alrededor de una hora.</p>`;
B+=sub("Qué necesita");
B+=`<ul><li>Una <b>computadora</b> con <b>Google Chrome</b> o <b>Microsoft Edge</b>. No se instala nada. La plataforma está pensada para pantallas de computadora, no de celular.</li>
<li>Una <b>cuenta aprobada</b>. Se pide en la pantalla de ingreso con «Continuar con Google» o con su correo.</li>
<li>El <b>plano de arquitectura en formato DXF</b>. En AutoCAD se obtiene con <b>Guardar como › DXF</b>. Para practicar no necesita el suyo: descargue el <b>plano de ejemplo</b> desde <b>Guía y manual › Plano para practicar</b>.</li></ul>`;
B+=sub("Cómo se usa el mouse en el plano");
B+=tbl(["Quiero…","Hago…"],[
 ["Acercar o alejar","Giro la <b>rueda</b> del mouse."],
 ["Mover la vista","Mantengo presionada la <b>rueda</b> y arrastro. También con la tecla <b>espacio</b> presionada."],
 ["Elegir un objeto","Un <b>clic</b> sobre él."],
 ["Elegir varios","<span class=\"k\">Ctrl</span> + clic en cada uno, o arrastro un rectángulo a su alrededor."],
 ["Ver sus datos","Un clic: aparecen a la derecha, en <b>Propiedades</b>. Con doble clic se abre su ventana."],
 ["Ver qué más puedo hacer","<b>Clic derecho</b> sobre el objeto."],
 ["Salir de una herramienta","Tecla <span class=\"k\">Esc</span>."],
 ["Corregir un error","<span class=\"k\">Ctrl</span> + <span class=\"k\">Z</span> deshace el último cambio. Puede usarlo muchas veces."]]);
B+=sub("Palabras que verá muchas veces");
B+=tbl(["Palabra","Qué es"],[
 ["Salida","Cada punto donde se usa electricidad: un foco o un tomacorriente. Los interruptores no cuentan como salidas."],
 ["Circuito","El grupo de salidas que protege un mismo interruptor del tablero. Se llaman C-1, C-2, C-3…"],
 ["Tablero","La caja donde están los interruptores de protección. El principal se llama TG (tablero general)."],
 ["Alimentador","El cable que lleva la energía del medidor al tablero."],
 ["Tubería","El tubo por donde van los cables. Se dibuja como una línea de un punto a otro."],
 ["Encendido","La letra que une un interruptor con sus focos: el interruptor «a» prende los focos «a»."],
 ["Máxima demanda","La potencia más grande que se espera usar al mismo tiempo. Define el cable principal."],
 ["Caída de tensión (ΔV)","Lo que baja el voltaje en el recorrido del cable. La norma pone un límite."],
 ["Criterio","Un valor que la norma no fija y que decide el proyectista. Siempre se puede cambiar."]]);
B+=`<div class="caja"><b class="t">Su trabajo se guarda solo</b><p>La plataforma guarda cada cambio. Arriba se lee «Guardado en el proyecto». No tema probar: todo se puede deshacer con Ctrl + Z.</p></div>`;
B+=fin;

B+=cap("Su primer proyecto, paso a paso");
B+=`<p>Siga los pasos en orden. Los <b>números rojos</b> de cada imagen son los que se nombran en el texto.</p>`;

B+=paso("Crear el proyecto",{
 haga:["En <b>Inicio</b>, pulse <b>Nuevo proyecto</b>.","Elija <b>Vivienda unifamiliar</b> (1).","En «¿Cómo va a trabajar?», elija <b>Diseño con plano</b> (2).","Escriba el <b>nombre</b> del proyecto (3). Los demás datos los puede completar después.","En «Sistema de suministro», deje <b>Monofásico 220 V</b>, el usual en una casa.","Pulse <b>Continuar</b>."],
 vera:"Se abre el <b>editor de diseño</b>, que pide el plano.",
 no:"Si «Continuar» no avanza, falta el nombre del proyecto.",
 fig:["g-asistente","Los datos del proyecto nuevo: tipo (1), cómo va a trabajar (2) y nombre (3)."]});

B+=paso("Abrir el plano de arquitectura",{
 haga:["Pulse <b>Abrir plano DXF</b> (1).","Busque el archivo del arquitecto, o <b>plano-ejemplo.dxf</b>, y ábralo."],
 vera:"El plano aparece en la pantalla, con sus muros, puertas y nombres.",
 no:"Si sale un aviso de formato, el archivo es DWG: ábralo en AutoCAD y use <b>Guardar como › DXF</b>.",
 fig:["g-abrir","El editor antes de abrir el plano."]});

B+=paso("Conocer la pantalla",{
 txt:`<p>Antes de dibujar, ubique estas seis zonas:</p>`+tbl(["N.°","Zona","Para qué sirve"],[
  ["1","Cinta de herramientas","Los botones, ordenados en pestañas: Inicio, Insertar, Dibujo, Medir, Vista, Láminas y Revisión."],
  ["2","Panel Proyecto","El resultado del cálculo, la cuenta de lo dibujado y las plantas."],
  ["3","Plano","Donde se dibuja."],
  ["4","Propiedades","Los datos de lo que eligió con un clic. Aquí se cambian."],
  ["5","Volver al proyecto","Cierra el editor. Lo dibujado queda guardado."],
  ["6","Avance","«Diseño 3/7» quiere decir que ya hizo 3 de los 7 pasos."]]),
 fig:["g-editor","Las seis zonas del editor de diseño."]});

B+=paso("Comprobar la escala",{
 haga:["Pulse <b>Inicio › Comprobar escala</b>.","Haga clic en los dos extremos de algo que conozca, por ejemplo una puerta de 0.90 m.","Si el valor no es el correcto, escriba el verdadero."],
 vera:"La barra de abajo dice la unidad del plano, por ejemplo «metros».",
 no:"No lo salte: si la escala está mal, todos los largos de cable salen mal."});

B+=paso("Encuadrar la planta",{
 txt:`<p>Encuadrar es decirle a la plataforma dónde está cada piso.</p>`,
 haga:["Pulse <b>Inicio › Encuadrar planta</b> (1).","Haga clic en una esquina, fuera de los muros, y luego en la esquina opuesta.","En el panel <b>Plantas</b> (2), elija a qué piso corresponde: <b>1er piso</b>."],
 vera:"Un marco a trazos con el nombre del piso.",
 no:"Si la casa tiene dos pisos dibujados uno al lado del otro, haga un marco para cada uno.",
 fig:["g-planta","La planta encuadrada como 1er piso."]});

B+=paso("Marcar los ambientes",{
 txt:`<p>El área de los ambientes techados sirve para calcular la máxima demanda.</p>`,
 haga:["Pulse <b>Dibujo › Ambientes</b>.","Pulse <b>Detectar ambientes</b> (1).","Revise la lista: el tipo y el área de cada uno. Corrija lo que haga falta."],
 vera:"Una fila por ambiente, con su área, la iluminación mínima y las reglas que le tocan.",
 no:"Si un ambiente no aparece, su contorno no está cerrado. Márquelo con <b>Dibujo › Área por puntos</b>, un clic en cada esquina.",
 fig:["g-ambientes","Ambientes detectados por sus nombres."]});

B+=paso("Poner el tablero y definir sus circuitos",{
 haga:["Pulse <b>Insertar › Tablero</b> y haga clic junto a un muro, en un lugar fácil de alcanzar.","Haga <b>doble clic</b> en el tablero: se abre su ventana.","Escriba su nombre, <b>TG</b> (1), y cuántos circuitos tendrá (2).","En cada circuito elija su tipo (4) y escriba para qué es (5). Las flechas (3) cambian el orden.","Pulse <b>Aceptar</b>."],
 vera:"El tablero muestra una salida por cada circuito: C-1, C-2, C-3…",
 txt2:`<p>En la casa de ejemplo se usan siete circuitos:</p>`+tbl(["Circuito","Tipo","Qué alimenta"],[["C-1","Alumbrado","Sala, cocina y lavandería"],["C-2","Alumbrado","Dormitorios, pasadizo y baño"],["C-3","Tomacorrientes","Sala"],["C-4","Tomacorrientes","Dormitorios y baño"],["C-5","Tomacorrientes cocina / lavandería","Cocina"],["C-6","Tomacorrientes cocina / lavandería","Lavandería"],["C-7","Carga especial","Terma"]]),
 no:"Si puso circuitos de más, baje el número o déjelos como <b>Reserva</b>.",
 fig:["g-tablero","Ventana del tablero con sus siete circuitos."]});

B+=paso("Colocar los focos, interruptores y tomacorrientes",{
 haga:["En la pestaña <b>Insertar</b>, pulse <b>Salida en techo</b> (2) y haga clic en el centro de cada ambiente.","Pulse <b>Unipolar</b> (3) y ponga un interruptor junto a cada puerta, del lado de la manija.","Pulse <b>Con tierra</b> (4) y ponga los tomacorrientes en los muros. En el baño y la lavandería, use <b>A prueba de agua</b>.","Ponga la <b>Terma</b>, el <b>Medidor</b> en la fachada y el <b>Pozo a tierra</b> en el jardín o patio (5)."],
 vera:"Los símbolos de la Norma DGE sobre el plano. Los de pared se pegan solos al muro.",
 txt2:`<p><b>Atajo:</b> con los ambientes marcados, <b>Insertar › Colocar luminarias</b> pone en cada ambiente las luminarias que pide el cálculo de iluminación, en una matriz pareja, y <b>Insertar › Colocar tomacorrientes</b> pone los que pide el CNE-Utilización en cada ambiente de la vivienda. Los dos muestran antes dónde quedarían y se deshacen con Ctrl + Z (ver ${refCap("Iluminación y diseño automático")}). En esta guía se colocan a mano para aprender cómo funciona cada símbolo.</p>`,
 no:"¿Quedó al revés? Con el símbolo elegido, la tecla <span class=\"k\">R</span> lo gira. <span class=\"k\">Esc</span> sale de la herramienta. En <b>Biblioteca de símbolos</b> (1) están todos.",
 fig:["g-insertar","Los artefactos ya colocados."]});

B+=paso("Unir todo con tuberías",{
 txt:`<p>Cada circuito es una cadena: sale del tablero, llega a la salida más cercana, de ahí a la siguiente y así hasta la última.</p>`,
 haga:["Pulse <b>Dibujo › En techo o pared</b> (1) para el alumbrado, o <b>En piso</b> (2) para los tomacorrientes.","Haga clic en la salida <b>C-1</b> del tablero y luego en el primer foco.","Siga: clic en ese foco y clic en el siguiente, hasta el último del circuito.","Una cada interruptor con su foco.","Repita con los demás circuitos.","Una el <b>medidor</b> con el tablero (es el alimentador) y el <b>pozo a tierra</b> con el tablero."],
 vera:"Lo que conecta toma el circuito del tablero sin escribirlo. El panel izquierdo dice «Todas las tuberías y artefactos están conectados».",
 no:"Si dice «Sin conectar», pulse <b>Elegirlos</b>: la plataforma señala los que faltan. ¿Prefiere que lo haga sola? Elija varias salidas y pulse <b>Ruta automática</b> (3). Con (4) se escriben los circuitos en las tuberías; con (5) se ocultan las áreas para ver mejor.",
 fig:["g-tuberias","El diseño completo: tuberías de techo (línea continua) y de piso (a trazos)."]});

B+=paso("Decir qué interruptor prende qué foco",{
 haga:["Elija un interruptor. En <b>Propiedades › Encendido</b> escriba una letra: <b>a</b>.","Elija los focos que prende (Ctrl + clic en cada uno) y escríbales la misma letra.","Siga con <b>b</b>, <b>c</b>, <b>d</b>… Una letra por interruptor.","Interruptor doble: escriba sus dos letras, <b>a,b</b>."],
 vera:"La letra aparece junto a cada símbolo. Los cables de cada tubería se cuentan solos.",
 fig:["g-varias","Cuatro focos elegidos (1): lo que cambie en Propiedades (2) se aplica a los cuatro."]});

B+=paso("Poner las potencias",{
 txt:`<p>Si no cambia nada, cada foco vale 100 W y cada tomacorriente 180 VA. Aquí pone las de sus equipos.</p>`,
 haga:["Pulse <b>Inicio › Potencias</b>.","A la izquierda elija todo el diseño, un tablero o un circuito (2). Con (1) puede buscarlo.","Escriba la potencia de cada tipo de salida (4). O marque varias filas (3), escriba el valor y pulse <b>Poner a las marcadas</b> (5).","Si duda de cuáles son, pulse <b>Ver en el plano</b> (6).","Pulse <b>Aplicar</b> (7) o <b>Aceptar</b>."],
 vera:"El total cambia al momento. La columna «Origen» dice de dónde sale cada valor: propia, del tipo de luminaria o de Parámetros.",
 no:"¿Se equivocó? <b>Volver a la de su tipo o Parámetros</b> quita lo escrito.",
 fig:["g-potencias","Ventana Potencias del diseño."]});

B+=paso("Revisar el diseño",{
 haga:["Pulse <b>Inicio › Revisar diseño</b>.","Lea cada observación (2). El botón <b>Ver</b> (3) la muestra en el plano.","Corrija y vuelva a revisar hasta no tener avisos."],
 vera:"Las observaciones de seguridad van primero y en rojo; luego los avisos y al final las notas. Las notas son solo información.",
 no:"«1 baño sin ducha reconocida» es una nota del ejemplo. Elija en el plano las líneas de la ducha y use clic derecho › <b>Es una ducha o tina</b>: así se mide la distancia a los tomacorrientes. El número de salidas por circuito (1) es un límite que puede cambiar.",
 fig:["g-revision","Revisión del diseño, sin avisos y con dos notas."]});

B+=paso("Ver el cálculo",{
 haga:["Pulse <b>Láminas › Datos para el cálculo</b>.","Compruebe que diga <b>Sí: con este diseño</b> (1).","Elija el tablero (2): verá cada circuito con sus salidas, su largo y su caída de tensión (4).","En <b>Ver en el plano</b> (3) puede elegir un circuito y verlo resaltado."],
 vera:"La caída de tensión en verde si cumple y en rojo si no.",
 no:"Si un circuito sale en rojo, es muy largo o tiene mucha carga: divídalo en dos o acerque el tablero.",
 fig:["g-datos","Los datos que el cálculo toma del plano."],
 fig2:["g-ver","Ver en el plano: elija el tablero (1) y el circuito (2); «Ir al plano» (3) lo selecciona en el editor."]});

B+=paso("Escribir los cables en el plano",{
 haga:["En <b>Datos para el cálculo › Resumen</b>, baje hasta el final.","Pulse <b>Escribir en el plano los conductores y diámetros del cálculo</b>."],
 vera:"Cada tubería muestra sus cables, su sección y su diámetro.",
 no:"Si después cambia el diseño, pulse el botón otra vez."});

B+=paso("Hacer la lámina en PDF",{
 haga:["Pulse <b>Láminas › Láminas</b>.","Deje el papel (1) y la escala (2) en <b>Automático</b>.","En «Qué va en la lámina» (3), elija la planta.","Pulse <b>Imprimir o guardar PDF</b> (4).","En la ventana del navegador, en <b>Destino</b>, elija <b>Guardar como PDF</b>."],
 vera:"Un PDF con el plano, la leyenda, el cuadro de circuitos y el rótulo.",
 no:"Si el PDF sale girado o sin enlaces, el destino era una impresora y no «Guardar como PDF».",
 fig:["g-lamina","Ventana Lámina."]});

B+=paso("Ver los resultados y descargar los documentos",{
 haga:["Pulse <b>Volver al proyecto</b>.","A la izquierda (1), el árbol del proyecto. Un punto verde es «bien»; ámbar, «falta un dato»; rojo, «no cumple».","En el centro (2), los resultados. Abajo (3), el resumen: debe decir <b>CONFORME</b>.","En <b>Proyecto › Exportar</b>: <b>Memoria Excel</b>, <b>Expediente PDF</b> y <b>DXF AutoCAD</b>."],
 vera:"Los archivos se descargan en su computadora.",
 no:"Si el Excel o el expediente no se habilitan, falta algún dato: pulse el punto ámbar del árbol.",
 fig:["g-resultados","Resultados del proyecto de ejemplo: conforme."]});
B+=`<div class="caja"><b class="t">¡Listo!</b><p>Ya hizo un proyecto completo. Antes de presentarlo, un <b>ingeniero electricista o mecánico electricista colegiado</b> debe revisarlo y firmarlo (EM.010, Art. 8).</p></div>`;
B+=fin;

B+=cap("¿Cómo hago para…?");
B+=`<p>Busque lo que necesita y siga el camino. El signo <b>›</b> separa la pestaña, el botón y la opción.</p>`;
B+=sub("Cambiar muchas cosas a la vez");
B+=tbl(["Quiero…","Camino"],[
 ["Elegir varios focos","<span class=\"k\">Ctrl</span> (o <span class=\"k\">Mayús</span>) + clic en cada uno. Otro clic lo quita."],
 ["Elegir todos los iguales","Clic derecho en uno › <b>Seleccionar todos los de este tipo</b>, o <b>… del mismo tipo en C-1</b>."],
 ["Elegir todo un circuito","Clic derecho en una de sus salidas › <b>Todo el circuito C-1</b>."],
 ["Encontrar lo que no tiene circuito","Clic derecho en un lugar vacío › <b>Seleccionar lo que no tiene circuito</b>."],
 ["Volver a elegir lo mismo de antes","Clic derecho en un lugar vacío › <b>Selección anterior</b>."],
 ["Guardar una selección para después","Clic derecho › <b>Guardar la selección como grupo…</b> Para usarla, clic derecho en un lugar vacío › <b>Grupo «…»</b>."],
 ["Copiar los datos de un foco a otros","Clic derecho en el modelo › <b>Copiar sus propiedades</b>. Elija los otros › clic derecho › <b>Pegar las propiedades</b>."],
 ["Cambiar la potencia de muchos","<b>Inicio › Potencias</b>."],
 ["Buscar y reemplazar","<b>Inicio › Buscar y reemplazar</b> (Ctrl + H). Elija qué buscar (1), vea cuántos coinciden (2), escriba el valor nuevo (3) y pulse <b>Reemplazar</b> (4)."]]);
B+=fig("g-reemplazar","Buscar y reemplazar: los seis focos del circuito C-1 pasan a 18 W.");
B+=sub("Dibujo y presentación");
B+=tbl(["Quiero…","Camino"],[
 ["Poner las luminarias que pide la norma","<b>Insertar › Colocar luminarias</b>: elija los ambientes, pulse <b>Ver en el plano</b> y luego <b>Colocar</b>."],
 ["Poner los tomacorrientes que pide el CNE","<b>Insertar › Colocar tomacorrientes</b>: igual que las luminarias. Revise después la cocina y el baño."],
 ["Cambiar el orden de los circuitos","Doble clic en el tablero › flechas ▲ ▼. Todo lo conectado se renumera solo."],
 ["Dar un color a cada circuito","<b>Inicio › Capas › Colores de circuitos</b>."],
 ["Que se vea bien en el fondo negro de AutoCAD","En Colores de circuitos › <b>Aplicar colores… › Vivos</b>."],
 ["Esconder los muebles del arquitecto","<b>Inicio › Capas</b> y apague su capa, o clic derecho en el mueble › <b>Ocultar la capa</b>."],
 ["Quitar del todo una capa de arquitectura","<b>Inicio › Capas</b>, elíjala y pulse <b>Eliminar</b>. Se recupera con <b>Restaurar eliminadas</b>."],
 ["Ver el diseño sin las áreas","<b>Dibujo</b> › desmarque <b>Mostrar las áreas</b>. El cálculo no cambia."],
 ["Quitar números que estorban","<b>Dibujo › Longitudes › No mostrar</b>, o clic derecho en una tubería › <b>Ocultar sus etiquetas</b>."],
 ["Una lámina con todos los pisos","<b>Láminas › Láminas</b> › Qué va en la lámina › <b>Todo el diseño eléctrico</b>."],
 ["Una lámina por piso","<b>Láminas › Una por planta</b>."],
 ["Cambiar el plano del arquitecto por uno nuevo","<b>Inicio › Actualizar arquitectura</b>. El diseño no se pierde."]]);
B+=sub("Cálculo y documentos");
B+=tbl(["Quiero…","Camino"],[
 ["Saber si un ambiente tiene suficiente luz","<b>Inicio › Cálculo de iluminación</b>: la columna <b>Estado</b> dice si cumple y cuántas luminarias faltan."],
 ["Cambiar el factor de mantenimiento o las reflectancias","<b>Parámetros › Parámetros de diseño › Iluminación</b>."],
 ["Cambiar el tipo de cable o un criterio","<b>Parámetros › Parámetros de diseño</b>. Escriba en <b>Buscar parámetro</b> lo que necesita."],
 ["Elegir cajas, tubos y tableros del metrado","<b>Resultados › Materiales</b> o <b>Parámetros › Materiales</b>."],
 ["Saber por qué un cable es tan grueso","<b>Resultados › Cuadro de conductores</b>. La marca <b>ΔV</b> indica que manda la caída de tensión."],
 ["Comprobar el largo de un circuito","<b>Cuadro de conductores › Verificar longitudes</b>."],
 ["Poner precios","<b>Resultados › Presupuesto</b>: escriba el precio de cada partida."],
 ["El diagrama unifilar","<b>Planos › Ver unifilar</b>."],
 ["Los planos en AutoCAD","<b>Láminas › Con la arquitectura</b> (en el editor), o <b>DXF AutoCAD</b> (en Planos)."],
 ["Guardar una copia en mi computadora","<b>Archivo › Guardar copia .json</b>."],
 ["Recuperar cómo estaba ayer","<b>Proyectos › Versiones</b> › Restaurar como copia."]]);
B+=fin;

B+=cap("Si algo no sale como esperaba");
B+=tbl(["Lo que pasa","Por qué","Qué hacer"],[
 ["El plano no abre","Es DWG, o el DXF está dañado","En AutoCAD: <b>Guardar como › DXF</b> y ábralo otra vez."],
 ["Los largos salen enormes o diminutos","La unidad del plano no es la correcta","<b>Inicio › Comprobar escala</b>."],
 ["Los símbolos se ven muy grandes o chicos","La escala de impresión es otra","<b>Dibujo › Escala de impresión</b>: use 1:50 o 1:75."],
 ["No veo lo que dibujé","Su capa está apagada o la vista está lejos","<b>Vista › Ajustar a la pantalla</b>. Luego <b>Inicio › Capas › Mostrar todas</b>."],
 ["No puedo elegir un muro","El plano está atenuado o la capa, oculta","En <b>Vista</b>, desmarque <b>Plano atenuado</b>."],
 ["«Sin conectar: 4 artefactos»","Falta una tubería, o su extremo no llegó al símbolo","Pulse <b>Elegirlos</b> y dibuje la tubería haciendo clic sobre el símbolo."],
 ["Un foco no toma su circuito","La cadena no llega al tablero","Siga las tuberías hasta el tablero. O elija el circuito en <b>Propiedades</b>."],
 ["Un circuito de tomacorrientes dice más de 12 salidas","La norma limita a 12 (Regla 070-3000(1))","Pase algunas a otro circuito. Los interruptores no cuentan. El alumbrado se agrupa por su carga (070-3000(3)): puede pasar de 12 si su corriente no supera el 80 % del interruptor."],
 ["Un ambiente dice «Bajo lo pedido»","Sus luminarias no dan la iluminancia de la EM.010","Agregue luminarias, use un tipo con más flujo o <b>Insertar › Colocar luminarias</b> con <b>Todos</b>."],
 ["Un ambiente no se detecta","Su contorno tiene un vano ancho o no está cerrado","<b>Dibujo › Área por puntos</b>."],
 ["El cálculo no cambia al dibujar","El proyecto usa los datos escritos","<b>Láminas › Datos para el cálculo</b> › elija <b>Sí: con este diseño</b>."],
 ["Dice «pendiente»","Falta un dato","Pase el mouse por encima: dice cuál falta."],
 ["Dice REVISAR en rojo","Algo no cumple la norma","<b>Resultados › Verificaciones</b>: lea cuál y pulse <b>Ir a…</b>"],
 ["El PDF sale girado o cortado","Se imprimió con una impresora","En <b>Destino</b>, elija <b>Guardar como PDF</b>."],
 ["No encuentro mi proyecto","Está en otra cuenta, otro navegador o en el sitio de pruebas","Ingrese con la misma cuenta. El sitio oficial y el de pruebas guardan por separado."],
 ["La pantalla se ve rara después de una actualización","El navegador usa archivos viejos","Pulse <span class=\"k\">Ctrl</span> + <span class=\"k\">F5</span>."]]);
B+=`<p>¿Sigue sin salir? Escriba desde <b>Soporte</b>, en el menú de inicio. Cuente qué quería hacer, qué pulsó y qué apareció; una captura de pantalla ayuda mucho.</p>`;
B+=fin;
