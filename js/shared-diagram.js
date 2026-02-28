/* ============================================================
   ML Zoo — Shared 2D Classification Diagram for Instance-Based Models
   Shows a 2D feature space with data points colored by class,
   decision regions, neighbor highlights, and query point.
   ============================================================ */
(function () {
    'use strict';

    var svg, g, width, height, xScale, yScale, zoom;
    var config = {};
    var margin = { top: 20, right: 30, bottom: 45, left: 55 };

    var CLASS_COLORS = ['#58a6ff', '#f85149', '#3fb950', '#d29922'];

    function init(containerSelector, cfg) {
        config = cfg || {};
        var container = document.querySelector(containerSelector);
        if (!container) return;

        width  = config.width  || container.clientWidth || 800;
        height = config.height || 400;

        svg = d3.select(containerSelector)
            .append('svg')
            .attr('viewBox', '0 0 ' + width + ' ' + height)
            .attr('preserveAspectRatio', 'xMidYMid meet')
            .style('width', '100%')
            .style('max-height', height + 'px');

        svg.append('defs')
            .append('clipPath')
            .attr('id', 'plot-clip')
            .append('rect')
            .attr('x', margin.left)
            .attr('y', margin.top)
            .attr('width', width - margin.left - margin.right)
            .attr('height', height - margin.top - margin.bottom);

        g = svg.append('g').attr('clip-path', 'url(#plot-clip)');

        var xDomain = config.xDomain || [0, 10];
        var yDomain = config.yDomain || [0, 10];

        xScale = d3.scaleLinear().domain(xDomain).range([margin.left, width - margin.right]);
        yScale = d3.scaleLinear().domain(yDomain).range([height - margin.bottom, margin.top]);

        /* Grid */
        var xGrid = svg.append('g')
            .attr('transform', 'translate(0,' + (height - margin.bottom) + ')')
            .call(d3.axisBottom(xScale).ticks(8).tickSize(-(height - margin.top - margin.bottom)).tickFormat(''));
        xGrid.attr('opacity', 0.08).select('.domain').remove();

        var yGrid = svg.append('g')
            .attr('transform', 'translate(' + margin.left + ',0)')
            .call(d3.axisLeft(yScale).ticks(6).tickSize(-(width - margin.left - margin.right)).tickFormat(''));
        yGrid.attr('opacity', 0.08).select('.domain').remove();

        var axisColor = getComputedStyle(document.documentElement).getPropertyValue('--text-muted') || '#6e7681';

        /* Axes */
        svg.append('g')
            .attr('class', 'x-axis')
            .attr('transform', 'translate(0,' + (height - margin.bottom) + ')')
            .call(d3.axisBottom(xScale).ticks(8))
            .selectAll('text,line,path').attr('stroke', axisColor).attr('fill', axisColor);

        svg.append('g')
            .attr('class', 'y-axis')
            .attr('transform', 'translate(' + margin.left + ',0)')
            .call(d3.axisLeft(yScale).ticks(6))
            .selectAll('text,line,path').attr('stroke', axisColor).attr('fill', axisColor);

        if (config.xLabel) {
            svg.append('text').attr('x', width / 2).attr('y', height - 5)
                .attr('text-anchor', 'middle').attr('fill', axisColor).attr('font-size', '12px')
                .text(config.xLabel);
        }
        if (config.yLabel) {
            svg.append('text').attr('x', -height / 2).attr('y', 15)
                .attr('transform', 'rotate(-90)').attr('text-anchor', 'middle')
                .attr('fill', axisColor).attr('font-size', '12px').text(config.yLabel);
        }

        /* Zoom */
        zoom = d3.zoom().scaleExtent([0.5, 5])
            .on('zoom', function (event) { g.attr('transform', event.transform); });
        svg.call(zoom);
    }

    /* ---------- Draw classification points ---------- */

    function drawPoints(points, opts) {
        opts = opts || {};
        var radius = opts.radius || 5;

        g.selectAll('.data-point').remove();

        var pts = g.selectAll('.data-point')
            .data(points)
            .enter()
            .append('circle')
            .attr('class', 'data-point')
            .attr('cx', function (d) { return xScale(d.x); })
            .attr('cy', function (d) { return yScale(d.y); })
            .attr('r', 0)
            .attr('fill', function (d) { return CLASS_COLORS[d.cls || 0]; })
            .attr('opacity', 0.8)
            .attr('stroke', '#fff')
            .attr('stroke-width', 1);

        pts.transition().duration(400).delay(function (d, i) { return i * 15; })
            .attr('r', radius);

        pts.on('mouseover', function (event, d) {
                d3.select(this).attr('r', radius + 3).attr('opacity', 1);
                showTooltip(event, d);
            })
            .on('mouseout', function () {
                d3.select(this).attr('r', radius).attr('opacity', 0.8);
                hideTooltip();
            });
    }

    /* ---------- Draw decision regions (heatmap) ---------- */

    function drawRegions(classifyFn, opts) {
        opts = opts || {};
        g.selectAll('.region-cell').remove();

        var xd = config.xDomain || [0, 10];
        var yd = config.yDomain || [0, 10];
        var res = opts.resolution || 40;
        var dx = (xd[1] - xd[0]) / res;
        var dy = (yd[1] - yd[0]) / res;
        var cellW = (width - margin.left - margin.right) / res;
        var cellH = (height - margin.top - margin.bottom) / res;

        var cells = [];
        for (var i = 0; i < res; i++) {
            for (var j = 0; j < res; j++) {
                var cx = xd[0] + (i + 0.5) * dx;
                var cy = yd[0] + (j + 0.5) * dy;
                var cls = classifyFn(cx, cy);
                if (cls !== -1) {
                    cells.push({ x: cx, y: cy, cls: cls, i: i, j: j });
                }
            }
        }

        g.selectAll('.region-cell')
            .data(cells)
            .enter()
            .append('rect')
            .attr('class', 'region-cell')
            .attr('x', function (d) { return margin.left + d.i * cellW; })
            .attr('y', function (d) { return margin.top + (res - 1 - d.j) * cellH; })
            .attr('width', cellW + 0.5)
            .attr('height', cellH + 0.5)
            .attr('fill', function (d) { return CLASS_COLORS[d.cls || 0]; })
            .attr('opacity', 0)
            .transition()
            .duration(300)
            .attr('opacity', opts.opacity || 0.12);
    }

    /* ---------- Draw neighborhood circle (radius or k-ring) ---------- */

    function drawNeighborhood(queryPoint, radius, opts) {
        opts = opts || {};
        g.selectAll('.neighborhood-circle').remove();

        if (!queryPoint) return;

        var cx = xScale(queryPoint.x);
        var cy = yScale(queryPoint.y);

        /* Convert data-space radius to pixel radius.
           Use the x-axis scale factor as reference. */
        var xd = config.xDomain || [0, 10];
        var pxPerUnit = (width - margin.left - margin.right) / (xd[1] - xd[0]);
        var pxRadius = radius * pxPerUnit;

        g.append('circle')
            .attr('class', 'neighborhood-circle')
            .attr('cx', cx)
            .attr('cy', cy)
            .attr('r', 0)
            .attr('fill', 'none')
            .attr('stroke', opts.color || '#f778ba')
            .attr('stroke-width', opts.strokeWidth || 2)
            .attr('stroke-dasharray', '6 3')
            .attr('opacity', 0.8)
            .transition()
            .duration(400)
            .attr('r', pxRadius);
    }

    /* ---------- Draw lines from query point to neighbors ---------- */

    function drawNeighborLinks(queryPoint, neighbors, opts) {
        opts = opts || {};
        g.selectAll('.neighbor-link').remove();

        if (!queryPoint || !neighbors || neighbors.length === 0) return;

        var qx = xScale(queryPoint.x);
        var qy = yScale(queryPoint.y);

        neighbors.forEach(function (nb, idx) {
            g.append('line')
                .attr('class', 'neighbor-link')
                .attr('x1', qx)
                .attr('y1', qy)
                .attr('x2', qx)
                .attr('y2', qy)
                .attr('stroke', opts.color || '#f778ba')
                .attr('stroke-width', opts.strokeWidth || 1.2)
                .attr('stroke-dasharray', '4 2')
                .attr('opacity', 0)
                .transition()
                .duration(350)
                .delay(idx * 60)
                .attr('x2', xScale(nb.x))
                .attr('y2', yScale(nb.y))
                .attr('opacity', 0.6);
        });
    }

    /* ---------- Draw highlighted query point ---------- */

    function drawQueryPoint(queryPoint, opts) {
        opts = opts || {};
        g.selectAll('.query-point').remove();

        if (!queryPoint) return;

        var cx = xScale(queryPoint.x);
        var cy = yScale(queryPoint.y);

        /* Outer ring pulse */
        g.append('circle')
            .attr('class', 'query-point')
            .attr('cx', cx)
            .attr('cy', cy)
            .attr('r', 0)
            .attr('fill', 'none')
            .attr('stroke', opts.ringColor || '#f778ba')
            .attr('stroke-width', 2)
            .attr('opacity', 0.6)
            .transition()
            .duration(500)
            .attr('r', 12);

        /* Inner filled circle */
        g.append('circle')
            .attr('class', 'query-point')
            .attr('cx', cx)
            .attr('cy', cy)
            .attr('r', 0)
            .attr('fill', opts.color || '#f778ba')
            .attr('stroke', '#fff')
            .attr('stroke-width', 2)
            .attr('opacity', 0.95)
            .transition()
            .duration(400)
            .attr('r', 7);

        /* "?" label */
        g.append('text')
            .attr('class', 'query-point')
            .attr('x', cx)
            .attr('y', cy - 16)
            .attr('text-anchor', 'middle')
            .attr('fill', opts.labelColor || '#f778ba')
            .attr('font-size', '11px')
            .attr('font-weight', '600')
            .attr('opacity', 0)
            .text(opts.label || '?')
            .transition()
            .duration(400)
            .attr('opacity', 0.9);
    }

    /* ---------- Highlight specific neighbor points ---------- */

    function highlightNeighbors(points, neighborIndices, opts) {
        opts = opts || {};

        g.selectAll('.neighbor-highlight').remove();

        if (!neighborIndices || neighborIndices.length === 0) return;

        neighborIndices.forEach(function (idx, i) {
            if (idx < 0 || idx >= points.length) return;
            var pt = points[idx];

            g.append('circle')
                .attr('class', 'neighbor-highlight')
                .attr('cx', xScale(pt.x))
                .attr('cy', yScale(pt.y))
                .attr('r', 0)
                .attr('fill', 'none')
                .attr('stroke', opts.color || '#f778ba')
                .attr('stroke-width', 2.5)
                .attr('opacity', 0)
                .transition()
                .duration(300)
                .delay(i * 50)
                .attr('r', 9)
                .attr('opacity', 0.85);
        });
    }

    /* ---------- Tooltip ---------- */

    var tooltipEl = null;

    function showTooltip(event, d) {
        if (!tooltipEl) {
            tooltipEl = document.createElement('div');
            tooltipEl.style.cssText = 'position:fixed;padding:6px 10px;background:rgba(0,0,0,.85);' +
                'color:#fff;font-size:12px;border-radius:4px;pointer-events:none;z-index:999;';
            document.body.appendChild(tooltipEl);
        }
        var label = d.label || ('Class ' + (d.cls || 0));
        tooltipEl.textContent = '(' + d.x.toFixed(2) + ', ' + d.y.toFixed(2) + ') \u2014 ' + label;
        tooltipEl.style.left = event.clientX + 12 + 'px';
        tooltipEl.style.top = event.clientY - 28 + 'px';
        tooltipEl.style.display = 'block';
    }

    function hideTooltip() {
        if (tooltipEl) tooltipEl.style.display = 'none';
    }

    /* ---------- Clear & reset ---------- */

    function clear() {
        if (g) {
            g.selectAll('.data-point,.region-cell,.neighborhood-circle,.neighbor-link,.query-point,.neighbor-highlight').remove();
        }
    }

    function resetZoom() {
        if (svg && zoom) svg.transition().duration(500).call(zoom.transform, d3.zoomIdentity);
    }

    /* ---------- Public API ---------- */

    window.MLZoo = window.MLZoo || {};
    window.MLZoo.diagram = {
        init: init,
        drawPoints: drawPoints,
        drawRegions: drawRegions,
        drawNeighborhood: drawNeighborhood,
        drawNeighborLinks: drawNeighborLinks,
        drawQueryPoint: drawQueryPoint,
        highlightNeighbors: highlightNeighbors,
        clear: clear,
        resetZoom: resetZoom,
        CLASS_COLORS: CLASS_COLORS,
        getScales: function () { return { x: xScale, y: yScale }; },
        getGroup: function () { return g; },
        getSvg: function () { return svg; }
    };
})();
