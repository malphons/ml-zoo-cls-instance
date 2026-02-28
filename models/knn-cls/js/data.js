/* ============================================================
   k-Nearest Neighbors Classifier — Data & Configuration
   Generates 2D classification data with two clusters and
   provides kNN classify functions for various k values.
   ============================================================ */
(function () {
    'use strict';

    /* ---------- Seeded PRNG (LCG, seed=42) ---------- */
    var seed = 42;
    function rand() {
        seed = (seed * 16807 + 0) % 2147483647;
        return (seed - 1) / 2147483646;
    }
    function randn() {
        var u = rand(), v = rand();
        return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }

    /* ---------- Generate 30 points, 2 classes ---------- */
    var points = [];
    var i;

    /* Class 0 — cluster around (3, 6) */
    for (i = 0; i < 15; i++) {
        var x0 = 3 + randn() * 1.3;
        var y0 = 6 + randn() * 1.3;
        points.push({
            x: Math.round(Math.max(0.2, Math.min(9.8, x0)) * 100) / 100,
            y: Math.round(Math.max(0.2, Math.min(9.8, y0)) * 100) / 100,
            cls: 0
        });
    }

    /* Class 1 — cluster around (7, 4) */
    for (i = 0; i < 15; i++) {
        var x1 = 7 + randn() * 1.3;
        var y1 = 4 + randn() * 1.3;
        points.push({
            x: Math.round(Math.max(0.2, Math.min(9.8, x1)) * 100) / 100,
            y: Math.round(Math.max(0.2, Math.min(9.8, y1)) * 100) / 100,
            cls: 1
        });
    }

    /* ---------- Euclidean distance ---------- */
    function dist(ax, ay, bx, by) {
        var dx = ax - bx, dy = ay - by;
        return Math.sqrt(dx * dx + dy * dy);
    }

    /* ---------- Get k nearest neighbor indices ---------- */
    function getKNearest(qx, qy, k) {
        var dists = points.map(function (p, idx) {
            return { idx: idx, d: dist(qx, qy, p.x, p.y) };
        });
        dists.sort(function (a, b) { return a.d - b.d; });
        return dists.slice(0, k).map(function (item) { return item.idx; });
    }

    /* ---------- kNN classify function ---------- */
    function makeClassifyFn(k) {
        return function (qx, qy) {
            var indices = getKNearest(qx, qy, k);
            var votes = [0, 0];
            for (var j = 0; j < indices.length; j++) {
                votes[points[indices[j]].cls]++;
            }
            return votes[0] >= votes[1] ? 0 : 1;
        };
    }

    /* Default classify uses k=5 */
    function classifyFn(qx, qy) {
        return makeClassifyFn(5)(qx, qy);
    }

    /* ---------- Query point for neighbor visualization ---------- */
    var queryPoint = { x: 5.0, y: 5.0 };

    /* Get neighbor data for a given k */
    function getNeighbors(k) {
        var indices = getKNearest(queryPoint.x, queryPoint.y, k);
        return {
            indices: indices,
            points: indices.map(function (idx) { return points[idx]; })
        };
    }

    /* Compute the distance to the k-th nearest neighbor (for drawing radius circle) */
    function getKRadius(k) {
        var dists = points.map(function (p) {
            return dist(queryPoint.x, queryPoint.y, p.x, p.y);
        });
        dists.sort(function (a, b) { return a - b; });
        return dists[Math.min(k - 1, dists.length - 1)];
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
        getKNearest: getKNearest,
        getNeighbors: getNeighbors,
        getKRadius: getKRadius,
        dist: dist
    };
})();
