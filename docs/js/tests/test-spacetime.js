// Test Suite: projection of the space-time figure, which the comparison of two editions draws

import { assert } from './test-runner.js';
import { createProjection, fitBox } from '../spacetime-renderer.js';

const CAMERAS = {
    oblique: { yaw: -0.55, pitch: 0.62 },
    front: { yaw: 0, pitch: 0 },
    top: { yaw: 0, pitch: Math.PI / 2 }
};

export const SpacetimeTests = {
    name: 'Raum-Zeit-Projektion',

    setup() {},

    tests: [
        {
            name: 'createProjection: von oben liegt Norden oben, von vorn liegt das spätere Jahr oben',
            run() {
                // The ground depth runs south, so north is the smaller z
                const top = createProjection(CAMERAS.top);
                assert(top(0, -1, 0).y < top(0, 1, 0).y, 'Norden oben');
                const front = createProjection(CAMERAS.front);
                assert(front(0, 0, 0.5).y < front(0, 0, -0.5).y, 'später oben');
                assert(front(1, 0, 0).x > front(-1, 0, 0).x, 'Osten rechts');
            }
        },
        {
            name: 'fitBox: der Quader passt in jeder Blickrichtung in die Figur',
            run() {
                const margin = { left: 50, right: 20, top: 20, bottom: 20 };
                for (const view of Object.values(CAMERAS)) {
                    const project = createProjection(view);
                    const fit = fitBox(1, 0.7, view, 800, 600, margin);
                    for (const x of [-1, 1]) for (const z of [-0.7, 0.7]) for (const h of [-0.65, 0.65]) {
                        const p = project(x, z, h);
                        const X = fit.screenX + (p.x - fit.cx) * fit.scale;
                        const Y = fit.screenY + (p.y - fit.cy) * fit.scale;
                        assert(X >= margin.left - 1e-6 && X <= 800 - margin.right + 1e-6, `X ${X.toFixed(1)} außerhalb`);
                        assert(Y >= margin.top - 1e-6 && Y <= 600 - margin.bottom + 1e-6, `Y ${Y.toFixed(1)} außerhalb`);
                    }
                }
            }
        }
    ]
};
