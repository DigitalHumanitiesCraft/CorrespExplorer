import assert from 'node:assert/strict';
import test from 'node:test';
import { TestRunner } from '../docs/js/tests/test-runner.js';

test('a teardown error fails its test exactly once', async () => {
    for (const failDuringTest of [false, true]) {
        const runner = new TestRunner();
        await runner.runSuite({
            name: 'Isolated runner check',
            tests: [{ name: 'cleanup', run() { if (failDuringTest) throw new Error('test failure'); } }],
            teardown() { throw new Error('cleanup failure'); }
        });
        assert.equal(runner.results.total, 1);
        assert.equal(runner.results.passed, 0);
        assert.equal(runner.results.failed, 1);
    }
});
