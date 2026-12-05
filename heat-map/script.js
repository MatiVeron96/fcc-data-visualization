// Mapa de calor: temperatura global mensual (freeCodeCamp · Data Visualization)
const DATA_URL =
  'https://raw.githubusercontent.com/freeCodeCamp/ProjectReferenceData/master/global-temperature.json';

const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

// El test de fCC exige los nombres de los meses EN INGLÉS en el eje Y (y los usa para
// comprobar la alineación de las celdas). En el tooltip seguimos usando castellano.
const MONTHS_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const width = 1000;
const height = 520;
const margin = { top: 10, right: 20, bottom: 110, left: 90 };
const innerWidth = width - margin.left - margin.right;
const innerHeight = height - margin.top - margin.bottom;

const tooltip = d3.select('#tooltip');
const locale = d3.formatLocale({ decimal: ',', thousands: '.', grouping: [3], currency: ['$', ''] });
const fmt1 = locale.format('.1f');
const fmtSigned = locale.format('+.1f');

d3.json(DATA_URL).then(({ baseTemperature, monthlyVariance }) => {
  // Los meses vienen de 1 a 12; los pasamos a 0–11 (como los usa JavaScript y como los esperan los tests)
  const data = monthlyVariance.map((d) => ({
    year: d.year,
    month: d.month - 1,
    variance: d.variance,
    temp: baseTemperature + d.variance,
  }));

  // X: una banda por año. Y: una banda por mes (Enero arriba)
  const years = [...new Set(data.map((d) => d.year))];
  const x = d3.scaleBand().domain(years).range([0, innerWidth]);
  const y = d3.scaleBand().domain(d3.range(12)).range([0, innerHeight]);

  // Color: dividimos el rango de temperaturas en 11 tramos, de azul (frío) a rojo (calor)
  const colors = [...d3.schemeRdYlBu[11]].reverse();
  const [minT, maxT] = d3.extent(data, (d) => d.temp);
  const step = (maxT - minT) / colors.length;
  const thresholds = d3.range(1, colors.length).map((i) => minT + i * step);
  const color = d3.scaleThreshold().domain(thresholds).range(colors);

  const svg = d3
    .select('#chart')
    .append('svg')
    .attr('viewBox', `0 0 ${width} ${height}`)
    .attr('role', 'img')
    .attr('aria-label', 'Mapa de calor de la temperatura global mensual entre 1753 y 2015');

  const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

  // Ejes: en X solo mostramos los años múltiplos de 10 para que no se amontonen
  g.append('g')
    .attr('id', 'x-axis')
    .attr('transform', `translate(0,${innerHeight})`)
    .call(d3.axisBottom(x).tickValues(years.filter((yr) => yr % 10 === 0)));

  g.append('g')
    .attr('id', 'y-axis')
    .call(d3.axisLeft(y).tickFormat((m) => MONTHS_EN[m]));

  // Una celda por mes de cada año
  g.selectAll('.cell')
    .data(data)
    .join('rect')
    .attr('class', 'cell')
    .attr('data-month', (d) => d.month)
    .attr('data-year', (d) => d.year)
    .attr('data-temp', (d) => d.temp)
    .attr('x', (d) => x(d.year))
    .attr('y', (d) => y(d.month))
    .attr('width', x.bandwidth())
    .attr('height', y.bandwidth())
    .attr('fill', (d) => color(d.temp))
    .on('mouseover', (event, d) => {
      tooltip
        .attr('data-year', d.year)
        .style('opacity', 1)
        .html(
          `<div class="tt-date">${MONTHS[d.month]} ${d.year}</div>` +
            `<div>${fmt1(d.temp)} °C</div>` +
            `<div>${fmtSigned(d.variance)} °C respecto de la base</div>`
        );
    })
    .on('mousemove', (event) => {
      tooltip.style('left', `${event.pageX + 14}px`).style('top', `${event.pageY - 28}px`);
    })
    .on('mouseout', () => tooltip.style('opacity', 0));

  // Leyenda: un rectángulo por tramo de color, con un eje que marca los cortes
  const legendWidth = 440;
  const legendHeight = 18;
  const legendX = d3.scaleLinear().domain([minT, maxT]).range([0, legendWidth]);

  const legend = svg
    .append('g')
    .attr('id', 'legend')
    .attr('transform', `translate(${margin.left},${height - 60})`);

  const bands = [minT, ...thresholds, maxT];
  legend
    .selectAll('rect')
    .data(colors)
    .join('rect')
    .attr('x', (c, i) => legendX(bands[i]))
    .attr('y', 0)
    .attr('width', (c, i) => legendX(bands[i + 1]) - legendX(bands[i]))
    .attr('height', legendHeight)
    .attr('fill', (c) => c);

  legend
    .append('g')
    .attr('transform', `translate(0,${legendHeight})`)
    .call(d3.axisBottom(legendX).tickValues(bands).tickFormat(fmt1));

  legend
    .append('text')
    .attr('class', 'axis-label')
    .attr('x', legendWidth + 12)
    .attr('y', legendHeight - 4)
    .text('Temperatura (°C)');
});
