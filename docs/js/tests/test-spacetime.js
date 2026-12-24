// Test Suite: projection of the space-time figure, which the comparison of two editions draws

import { assert } from './test-runner.js';
import { createProjection } from '../spacetime-renderer.js';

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
        }
    ]
};
