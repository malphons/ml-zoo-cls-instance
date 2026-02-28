/* ============================================================
   Radius Neighbors Classifier — Data & Configuration
   Generates 2D classification data with varying density and
   provides radius-based classify functions for various radii.
   ============================================================ */
(function () {
    'use strict';

    /* ---------- Seeded PRNG (LCG, seed=77) ---------- */
    var seed = 77;
    function rand() {
        seed = (seed * 16807 + 0) % 2147483647;
        return (seed - 1) / 2147483646;
    }
    function randn() {
        var u = rand(), v = rand();
        return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }

    /* ---------- Generate 30 points, 2 classes with varying density ---------- */
    var points = [];
    var i;

    /* Class 0 — dense cluster around (3, 7) */
    for (i = 0; i < 10; i++) {
        var x0a = 3 + randn() * 0.8;
        var y0a = 7 + randn() * 0.8;
        points.push({
            x: Math.round(Math.max(0.2, Math.min(9.8, x0a)) * 100) / 100,
            y: Math.round(Math.max(0.2, Math.min(9.8, y0a)) * 100) / 100,
            cls: 0
        });
    }

    /* Class 0 — sparse outliers around (2, 3) */
    for (i = 0; i < 5; i++) {
        var x0b = 2 + randn() * 1.5;
        var y0b = 3 + randn() * 1.5;
        points.push({
            x: Math.round(Math.max(0.2, Math.min(9.8, x0b)) * 100) / 100,
            y: Math.round(Math.max(0.2, Math.min(9.8, y0b)) * 100) / 100,
            cls: 0
        });
    }

    /* Class 1 — dense cluster around (7, 3) */
    for (i = 0; i < 10; i++) {
        var x1a = 7 + randn() * 0.8;
        var y1a = 3 + randn() * 0.8;
        points.push({
            x: Math.round(Math.max(0.2, Math.min(9.8, x1a)) * 100) / 100,
            y: Math.round(Math.max(0.2, Math.min(9.8, y1a)) * 100) / 100,
            cls: 1
        });
    }

    /* Class 1 — sparse outliers around (8, 8) */
    for (i = 0; i < 5; i++) {
        var x1b = 8 + randn() * 1.5;
        var y1b = 8 + randn() * 1.5;
        points.push({
            x: Math.round(Math.max(0.2, Math.min(9.8, x1b)) * 100) / 100,
            y: Math.round(Math.max(0.2, Math.min(9.8, y1b)) * 100) / 100,
            cls: 1
        });
    }

    /* ---------- Euclidean distance ---------- */
    function dist(ax, ay, bx, by) {
        var dx = ax - bx, dy = ay - by;
        return Math.sqrt(dx * dx + dy * dy);
    }

    /* ---------- Get all neighbors within radius ---------- */
    function getRadiusNeighborIndices(qx, qy, radius) {
        var indices = [];
        for (var j = 0; j < points.length; j++) {
            if (dist(qx, qy, points[j].x, points[j].y) <= radius) {
                indices.push(j);
            }
        }
        return indices;
    }

    /* ---------- Radius-based classify function ---------- */
    function makeClassifyFn(radius) {
        return function (qx, qy) {
            var indices = getRadiusNeighborIndices(qx, qy, radius);
            if (indices.length === 0) return -1; /* no neighbors — outlier */
            var votes = [0, 0];
            for (var j = 0; j < indices.length; j++) {
                votes[points[indices[j]].cls]++;
            }
            return votes[0] >= votes[1] ? 0 : 1;
        };
    }

    /* Default classify uses radius=1.5 */
    function classifyFn(qx, qy) {
        return makeClassifyFn(1.5)(qx, qy);
    }

    /* ---------- Query point for radius visualization ---------- */
    var queryPoint = { x: 5.0, y: 5.0 };

    /* Get neighbors within radius of query point */
    function getNeighbors(radius) {
        var indices = getRadiusNeighborIndices(queryPoint.x, queryPoint.y, radius);
        return {
            indices: indices,
            points: indices.map(function (idx) { return points[idx]; }),
            count: indices.length
        };
    }

    /* ---------- Export ---------- */
    window.MLZoo = window.MLZoo || {};
    window.MLZoo.modelData = {
        config: {
            width: 800,
            height: 400,
            xDomain: [0, 10],
            yDomain: [0, 10],
            accentColor: '#f778ba',
            xLabel: 'Feature x\u2081',
            yLabel: 'Feature x\u2082'
        },
        points: points,
        queryPoint: queryPoint,
        classifyFn: classifyFn,
        makeClassifyFn: makeClassifyFn,
        getRadiusNeighborIndices: getRadiusNeighborIndices,
        getNeighbors: getNeighbors,
        dist: dist
    };
})();
