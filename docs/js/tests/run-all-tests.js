// Main Test Entry Point
// Registers and runs every test suite

import { runTests } from './test-runner.js';
import { CMIFParserTests } from './test-cmif-parser.js';
import { AggregationTests } from './test-aggregation.js';
import { FormattersTests } from './test-formatters.js';
import { StateManagerTests } from './test-state-manager.js';
import { DOMCacheTests } from './test-dom-cache.js';
import { SecurityTests } from './test-security.js';
import { BasketTests } from './test-basket.js';
import { ResearchPathTests } from './test-research-paths.js';
import { DemoTests } from './test-demo.js';
import { CorrespSearchTests } from './test-correspsearch.js';
import { PlaceModelTests } from './test-place-model.js';
import { SpacetimeTests } from './test-spacetime.js';
import { ExchangeYearTests } from './test-exchange-years.js';
import { NetworkTests } from './test-network.js';
import { TopicsTests } from './test-topics.js';
import { SelectionTests } from './test-selection.js';
import { LettersTests } from './test-letters.js';
import { TimeTests } from './test-time.js';
import { PersonProfileTests } from './test-person-profile.js';
import { MentionsTests } from './test-mentions.js';
import { DashboardTests } from './test-dashboard.js';
import { CountingTests } from './test-counting.js';
import { ViewAddressTests } from './test-view-address.js';

/**
 * Run all registered suites
 */
export async function runAllTests() {
    console.log('Starting CorrespExplorer Test Suite...\n');

    const suites = [
        // Business logic (CMIF data processing)
        CMIFParserTests,
        AggregationTests,
        CountingTests,
        FormattersTests,
        SecurityTests,
        ResearchPathTests,
        DemoTests,
        CorrespSearchTests,
        PlaceModelTests,
        SpacetimeTests,
        NetworkTests,
        ExchangeYearTests,
        TopicsTests,
        SelectionTests,
        LettersTests,
        TimeTests,
        PersonProfileTests,
        MentionsTests,
        DashboardTests,

        // Infrastructure (State Management)
        StateManagerTests,
        ViewAddressTests,
        DOMCacheTests,
        BasketTests
    ];

    const results = await runTests(suites);

    // Results for programmatic callers such as the test page
    return results;
}

// test.html owns the single run trigger (Run button and ?test=true), so the suites never run
// twice against the shared state singleton
if (typeof window !== 'undefined') {
    window.runAllTests = runAllTests;
}
