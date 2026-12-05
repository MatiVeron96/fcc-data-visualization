// Gráfico de barras: PBI de Estados Unidos (freeCodeCamp · Data Visualization)
const DATA_URL =
  'https://raw.githubusercontent.com/freeCodeCamp/ProjectReferenceData/master/GDP-data.json';

// Tamaño del lienzo y márgenes (el SVG escala con viewBox)
const width = 960;
const height = 480;
const margin = { top: 20, right: 20, bottom: 50, left: 70 };
const innerWidth = width - margin.left - margin.right;
const innerHeight = height - margin.top - margin.bottom;

const tooltip = d3.select('#tooltip');

// Números en formato argentino: punto para miles, coma para decimales
const locale = d3.formatLocale({ decimal: ',', thousands: '.', grouping: [3], currency: ['US$ ', ''] });

// Formatos para el tooltip: trimestre y miles de millones
const quarterOf = (date) => `T${Math.floor(date.getUTCMonth() / 3) + 1}`;
const formatGdp = locale.format(',.1f');

d3.json(DATA_URL).then(({ data }) => {
  // Cada fila viene como ["1947-01-01", 243.1]
  const parsed = data.map(([dateStr, gdp]) => ({
    dateStr,
    date: new Date(dateStr),
    gdp,
  }));

  // Escalas: tiempo en X, lineal en Y (arranca en 0 para que las alturas sean honestas)
  const x = d3
    .scaleTime()
    .domain(d3.extent(parsed, (d) => d.date))
    .range([0, innerWidth]);

  const y = d3
    .scaleLinear()
    .domain([0, d3.max(parsed, (d) => d.gdp)])
    .nice()
    .range([innerHeight, 0]);

  const barWidth = innerWidth / parsed.length;

  const svg = d3
    .select('#chart')
    .append('svg')
    .attr('viewBox', `0 0 ${width} ${height}`)
    .attr('role', 'img')
    .attr('aria-label', 'Gráfico de barras del PBI de Estados Unidos entre 1947 y 2015');

  const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

  // Ejes generados con d3.axis (los tests de fCC miden las posiciones de los ticks)
  g.append('g')
    .attr('id', 'x-axis')
    .attr('transform', `translate(0,${innerHeight})`)
    .call(d3.axisBottom(x).ticks(d3.timeYear.every(5)));

  // Ojo: el test de fCC lee el número de cada tick, así que acá NO van separadores de miles
  // ("18.000" lo interpretaría como 18). El formato argentino queda solo en el tooltip.
  g.append('g').attr('id', 'y-axis').call(d3.axisLeft(y).tickFormat(d3.format('d')));

  // Rótulo del eje Y
  g.append('text')
    .attr('class', 'axis-label')
    .attr('transform', 'rotate(-90)')
    .attr('x', -innerHeight / 2)
    .attr('y', -55)
    .attr('text-anchor', 'middle')
    .text('PBI (miles de millones de USD)');

  // Una barra por dato
  g.selectAll('.bar')
    .data(parsed)
    .join('rect')
    .attr('class', 'bar')
    .attr('data-date', (d) => d.dateStr)
    .attr('data-gdp', (d) => d.gdp)
    .attr('x', (d) => x(d.date))
    .attr('y', (d) => y(d.gdp))
    .attr('width', barWidth)
    .attr('height', (d) => innerHeight - y(d.gdp))
    .on('mouseover', (event, d) => {
      tooltip
        .attr('data-date', d.dateStr)
        .style('opacity', 1)
        .html(
          `<div class="tt-date">${d.date.getUTCFullYear()} ${quarterOf(d.date)}</div>` +
            `<div>US$ ${formatGdp(d.gdp)} mil millones</div>`
        );
    })
    .on('mousemove', (event) => {
      tooltip.style('left', `${event.pageX + 14}px`).style('top', `${event.pageY - 28}px`);
    })
    .on('mouseout', () => {
      tooltip.style('opacity', 0);
    });
});
