// Treemap: ventas de videojuegos por plataforma (freeCodeCamp · Data Visualization)
const DATA_URL =
  'https://cdn.freecodecamp.org/testable-projects-fcc/data/tree_map/video-game-sales-data.json';

const width = 960;
const height = 600;

const tooltip = d3.select('#tooltip');
const locale = d3.formatLocale({ decimal: ',', thousands: '.', grouping: [3], currency: ['$', ''] });
const fmtSales = locale.format(',.2f');

d3.json(DATA_URL).then((data) => {
  // 1) Armamos la jerarquía: raíz → plataformas → juegos.
  //    .sum() le da a cada nodo el total de ventas de sus hijos; .sort() pone los más grandes primero.
  const root = d3
    .hierarchy(data)
    .sum((d) => (d.value ? Number(d.value) : 0))
    .sort((a, b) => b.value - a.value);

  // 2) d3.treemap calcula x0, y0, x1, y1 de cada hoja: el área es proporcional a las ventas
  d3.treemap().size([width, height]).paddingInner(1)(root);

  // Un color por plataforma (18 en total, así que combinamos dos paletas)
  const platforms = data.children.map((c) => c.name);
  const color = d3.scaleOrdinal().domain(platforms).range([...d3.schemeTableau10, ...d3.schemeSet3]);

  const svg = d3
    .select('#chart')
    .append('svg')
    .attr('viewBox', `0 0 ${width} ${height}`)
    .attr('role', 'img')
    .attr('aria-label', 'Treemap de los 100 videojuegos más vendidos agrupados por plataforma');

  // Un grupo <g> por juego, ubicado en la esquina de su rectángulo
  const leaf = svg
    .selectAll('g')
    .data(root.leaves())
    .join('g')
    .attr('transform', (d) => `translate(${d.x0},${d.y0})`);

  leaf
    .append('rect')
    .attr('class', 'tile')
    .attr('data-name', (d) => d.data.name)
    .attr('data-category', (d) => d.data.category)
    .attr('data-value', (d) => d.data.value)
    .attr('width', (d) => d.x1 - d.x0)
    .attr('height', (d) => d.y1 - d.y0)
    .attr('fill', (d) => color(d.data.category))
    .on('mouseover', (event, d) => {
      tooltip
        .attr('data-value', d.data.value)
        .style('opacity', 1)
        .html(
          `<div class="tt-name">${d.data.name}</div>` +
            `<div>Plataforma: ${d.data.category}</div>` +
            `<div>${fmtSales(Number(d.data.value))} millones de copias</div>`
        );
    })
    .on('mousemove', (event) => {
      tooltip.style('left', `${event.pageX + 14}px`).style('top', `${event.pageY - 28}px`);
    })
    .on('mouseout', () => tooltip.style('opacity', 0));

  // Nombre del juego dentro del rectángulo, partido en palabras (una por renglón).
  // Un clipPath recorta el texto que no entra.
  leaf
    .append('clipPath')
    .attr('id', (d, i) => `clip-${i}`)
    .append('rect')
    .attr('width', (d) => d.x1 - d.x0)
    .attr('height', (d) => d.y1 - d.y0);

  leaf
    .append('text')
    .attr('class', 'tile-label')
    .attr('clip-path', (d, i) => `url(#clip-${i})`)
    .selectAll('tspan')
    .data((d) => d.data.name.split(/(?=[A-Z][a-z])|\s+/))
    .join('tspan')
    .attr('x', 4)
    .attr('y', (w, i) => 13 + i * 11)
    .text((w) => w);

  // Leyenda en un SVG aparte, en una grilla de 6 columnas
  const cols = 6;
  const itemW = 150;
  const itemH = 24;
  const legendSvg = d3
    .select('#legend-wrap')
    .append('svg')
    .attr('viewBox', `0 0 ${cols * itemW} ${Math.ceil(platforms.length / cols) * itemH}`);

  const legend = legendSvg.append('g').attr('id', 'legend');

  const item = legend
    .selectAll('g')
    .data(platforms)
    .join('g')
    .attr('transform', (p, i) => `translate(${(i % cols) * itemW},${Math.floor(i / cols) * itemH})`);

  item.append('rect').attr('class', 'legend-item').attr('width', 14).attr('height', 14).attr('fill', (p) => color(p));
  item.append('text').attr('x', 20).attr('y', 11).text((p) => p);
});
