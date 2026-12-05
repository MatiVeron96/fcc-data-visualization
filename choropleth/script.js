// Mapa coroplético: nivel educativo por condado (freeCodeCamp · Data Visualization)
const EDUCATION_URL =
  'https://cdn.freecodecamp.org/testable-projects-fcc/data/choropleth_map/for_user_education.json';
const COUNTIES_URL =
  'https://cdn.freecodecamp.org/testable-projects-fcc/data/choropleth_map/counties.json';

// El TopoJSON ya viene proyectado para un lienzo de ~960 × 600,
// así que usamos d3.geoPath() SIN proyección
const width = 960;
const height = 640;

const tooltip = d3.select('#tooltip');
const locale = d3.formatLocale({ decimal: ',', thousands: '.', grouping: [3], currency: ['$', ''] });
const fmtPct = (v) => `${locale.format('.1f')(v)} %`;

Promise.all([d3.json(EDUCATION_URL), d3.json(COUNTIES_URL)]).then(([education, us]) => {
  // Índice para buscar rápido los datos de cada condado por su código FIPS
  const byFips = new Map(education.map((d) => [d.fips, d]));

  // TopoJSON → GeoJSON: una "feature" por condado; y una malla con los límites entre estados
  const counties = topojson.feature(us, us.objects.counties).features;
  const stateBorders = topojson.mesh(us, us.objects.states, (a, b) => a !== b);

  // Color: 8 tramos de verde-azulado según el porcentaje
  const [minE, maxE] = d3.extent(education, (d) => d.bachelorsOrHigher);
  const colors = d3.schemeGnBu[9].slice(1);
  const step = (maxE - minE) / colors.length;
  const thresholds = d3.range(1, colors.length).map((i) => minE + i * step);
  const color = d3.scaleThreshold().domain(thresholds).range(colors);

  const path = d3.geoPath();

  const svg = d3
    .select('#chart')
    .append('svg')
    .attr('viewBox', `0 0 ${width} ${height}`)
    .attr('role', 'img')
    .attr('aria-label', 'Mapa de Estados Unidos por condado según el porcentaje de adultos con título universitario');

  // Leyenda (arriba a la derecha)
  const legendWidth = 300;
  const legendX = d3.scaleLinear().domain([minE, maxE]).range([0, legendWidth]);
  const bands = [minE, ...thresholds, maxE];

  const legend = svg.append('g').attr('id', 'legend').attr('transform', `translate(${width - legendWidth - 40},16)`);

  legend
    .selectAll('rect')
    .data(colors)
    .join('rect')
    .attr('x', (c, i) => legendX(bands[i]))
    .attr('width', (c, i) => legendX(bands[i + 1]) - legendX(bands[i]))
    .attr('height', 10)
    .attr('fill', (c) => c);

  legend
    .append('g')
    .attr('transform', 'translate(0,10)')
    .call(d3.axisBottom(legendX).tickValues(bands).tickFormat((v) => `${Math.round(v)}%`).tickSize(14))
    .call((ax) => ax.select('.domain').remove());

  // Condados
  const map = svg.append('g').attr('transform', 'translate(0,40)');

  map
    .selectAll('.county')
    .data(counties)
    .join('path')
    .attr('class', 'county')
    .attr('d', path)
    .attr('data-fips', (d) => d.id)
    .attr('data-education', (d) => byFips.get(d.id)?.bachelorsOrHigher ?? 0)
    .attr('fill', (d) => {
      const row = byFips.get(d.id);
      return row ? color(row.bachelorsOrHigher) : '#ccc';
    })
    .on('mouseover', (event, d) => {
      const row = byFips.get(d.id);
      if (!row) return;
      tooltip
        .attr('data-education', row.bachelorsOrHigher)
        .style('opacity', 1)
        .html(
          `<div class="tt-name">${row.area_name}, ${row.state}</div>` +
            `<div>${fmtPct(row.bachelorsOrHigher)} con título universitario</div>`
        );
    })
    .on('mousemove', (event) => {
      tooltip.style('left', `${event.pageX + 14}px`).style('top', `${event.pageY - 28}px`);
    })
    .on('mouseout', () => tooltip.style('opacity', 0));

  // Límites entre estados, encima de los condados
  map.append('path').datum(stateBorders).attr('class', 'states').attr('d', path);
});
