// Gráfico de dispersión: dopaje en el ciclismo (freeCodeCamp · Data Visualization)
const DATA_URL =
  'https://raw.githubusercontent.com/freeCodeCamp/ProjectReferenceData/master/cyclist-data.json';

const width = 960;
const height = 520;
const margin = { top: 20, right: 30, bottom: 50, left: 70 };
const innerWidth = width - margin.left - margin.right;
const innerHeight = height - margin.top - margin.bottom;

const tooltip = d3.select('#tooltip');
const formatTime = d3.timeFormat('%M:%S');

d3.json(DATA_URL).then((data) => {
  // El tiempo viene como "36:50". Lo pasamos a un objeto Date (los tests lo exigen así)
  // usando una fecha fija: solo nos importan los minutos y segundos.
  const parsed = data.map((d) => {
    const [min, sec] = d.Time.split(':').map(Number);
    return { ...d, time: new Date(1970, 0, 1, 0, min, sec), doping: d.Doping !== '' };
  });

  // X: años, con un año de margen a cada lado para que los puntos no queden pegados al borde
  const x = d3
    .scaleLinear()
    .domain([d3.min(parsed, (d) => d.Year) - 1, d3.max(parsed, (d) => d.Year) + 1])
    .range([0, innerWidth]);

  // Y: tiempo. El más rápido arriba, como en un podio
  const y = d3
    .scaleTime()
    .domain(d3.extent(parsed, (d) => d.time))
    .nice()
    .range([0, innerHeight]);

  const svg = d3
    .select('#chart')
    .append('svg')
    .attr('viewBox', `0 0 ${width} ${height}`)
    .attr('role', 'img')
    .attr('aria-label', 'Tiempos de ascenso a Alpe d\'Huez por año, marcando casos de dopaje');

  const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

  // Ejes: años sin separador de miles ("1995", no "1,995") y tiempos en formato mm:ss
  g.append('g')
    .attr('id', 'x-axis')
    .attr('transform', `translate(0,${innerHeight})`)
    .call(d3.axisBottom(x).tickFormat(d3.format('d')));

  g.append('g').attr('id', 'y-axis').call(d3.axisLeft(y).tickFormat(formatTime));

  g.append('text')
    .attr('class', 'axis-label')
    .attr('transform', 'rotate(-90)')
    .attr('x', -innerHeight / 2)
    .attr('y', -50)
    .attr('text-anchor', 'middle')
    .text('Tiempo (minutos)');

  // Un punto por corredor/año
  g.selectAll('.dot')
    .data(parsed)
    .join('circle')
    .attr('class', (d) => `dot ${d.doping ? 'doping' : 'clean'}`)
    .attr('data-xvalue', (d) => d.Year)
    .attr('data-yvalue', (d) => d.time.toISOString())
    .attr('cx', (d) => x(d.Year))
    .attr('cy', (d) => y(d.time))
    .attr('r', 6)
    .on('mouseover', (event, d) => {
      tooltip
        .attr('data-year', d.Year)
        .style('opacity', 1)
        .html(
          `<div class="tt-name">${d.Name} (${d.Nationality})</div>` +
            `<div>Año ${d.Year} · Tiempo ${d.Time} · Puesto ${d.Place}</div>` +
            (d.doping ? `<div class="tt-doping">${d.Doping}</div>` : '')
        );
    })
    .on('mousemove', (event) => {
      tooltip.style('left', `${event.pageX + 14}px`).style('top', `${event.pageY - 28}px`);
    })
    .on('mouseout', () => tooltip.style('opacity', 0));

  // Leyenda
  const legendItems = [
    { cls: 'doping', label: 'Con denuncias de dopaje' },
    { cls: 'clean', label: 'Sin denuncias de dopaje' },
  ];

  const legend = g
    .append('g')
    .attr('id', 'legend')
    .attr('transform', `translate(${innerWidth - 200},${innerHeight / 2})`);

  const item = legend
    .selectAll('g')
    .data(legendItems)
    .join('g')
    .attr('transform', (d, i) => `translate(0,${i * 24})`);

  // Ojo: la leyenda NO usa la clase "dot"; los tests tratan cada .dot como un dato
  item.append('circle').attr('class', (d) => `swatch ${d.cls}`).attr('r', 6).attr('cx', 6).attr('cy', 0);
  item.append('text').attr('x', 20).attr('dy', '0.35em').text((d) => d.label);
});
