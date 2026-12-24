// State manager: one filter state for all views (ADR-003), so every view and the URL see the same
// letter set, and subscribers learn about changes without importing each other

import { LETTER_FEATURES } from './constants.js';
import { matchesLetterFilters, normalizePlaceKey } from './letter-filters.js';
import { mentionKeyIn, onlyMentioned } from './utils.js';

export { isLetterBetween } from './letter-filters.js';

/**
 * AppState
 *
 * - data: loaded CMIF data (letters, indices, meta)
 * - filters: active filters (temporal, languages, person, subject, place, quality)
 * - ui: UI state (currentView, selected items, search terms, sort orders)
 */
class AppState {
    constructor() {
        // Core data
        this.data = {
            letters: [],
            indices: {
                persons: {},
                places: {},
                subjects: {},
                languages: {}
            },
            meta: {},
            placeAggregation: {}
        };

        // Filter state
        this.filters = {
            temporal: null,              // { min, max } or { undated: true }
            year: null,                  // one year picked in a figure; leaves the period as it is
            languages: null,             // null = no filter, array = allowed codes (empty = none)
            person: null,                // personKey: authority id, else name; also of a person only mentioned
            partner: null,               // second personKey: with person, only letters between the two
            mention: null,               // personKey: letters that mention the person, whoever wrote them
            subject: null,               // Subject URI, else id or label
            place: null,                 // placeKey: GeoNames id, else name
            receiving: null,             // placeKey: letters received at the place
            features: null,              // null = no filter, array of LETTER_FEATURES keys (all must hold)
            quality: {
                preciseDates: false,
                knownPersons: false,
                locatedPlaces: false
            }
        };

        // UI state
        this.ui = {
            currentView: 'overview',
            // The letters drawer at the lower edge of the views; part of a shared link
            drawerOpen: false,

            // Topics view
            selectedTopicId: null,
            topicsSearchTerm: '',
            topicsSortOrder: 'count-desc',

            // Places view
            selectedPlaceId: null,
            placesSearchTerm: '',
            placesSortOrder: 'count-desc',

            // Network view
            networkMode: 'contemporaries',
            networkMinYears: 3,
            networkMaxNodes: 50,
            networkMinCooccurrence: 5,
            networkColorMode: 'type',

            // Mentions Flow view
            mentionsFlowMode: 'sankey',
            mentionsTopN: 20,
            mentionsMinCount: 2,
            mentionsMinSenderMentions: 5,

            // Map view
            mapColorMode: 'language',

            // Views of places: letters sent from a place or received at it ('sent', 'received')
            placeRole: 'sent',

            // General
            dateRange: { min: 1800, max: 2000 },
            availableViews: {}
        };

        // Map infrastructure (not part of reactive state)
        this.mapInstance = null;
        this.mapInitialized = false;

        // Subscribers for state changes
        this.subscribers = {
            data: [],
            filters: [],
            ui: []
        };

        // Computed state cache
        this._filteredLetters = null;
        this._filtersDirty = true;
    }

    /**
     * Subscribe to state changes
     * @param {string} stateKey - 'data', 'filters', or 'ui'
     * @param {Function} callback - Function to call when state changes
     * @returns {Function} Unsubscribe function
     */
    subscribe(stateKey, callback) {
        if (!this.subscribers[stateKey]) {
            console.warn(`Unknown state key: ${stateKey}`);
            return () => {};
        }

        this.subscribers[stateKey].push(callback);

        // Return unsubscribe function
        return () => {
            const index = this.subscribers[stateKey].indexOf(callback);
            if (index > -1) {
                this.subscribers[stateKey].splice(index, 1);
            }
        };
    }

    /**
     * Notify all subscribers of a state change
     * @param {string} stateKey - Which part of state changed
     */
    notify(stateKey) {
        if (this.subscribers[stateKey]) {
            this.subscribers[stateKey].forEach(callback => {
                try {
                    callback(this[stateKey]);
                } catch (error) {
                    console.error('Error in state subscriber:', error);
                }
            });
        }
    }

    /**
     * Set data (letters, indices, meta)
     * @param {Object} newData - Data object with letters, indices, meta
     */
    setData(newData) {
        this.data = {
            letters: newData.letters || [],
            indices: newData.indices || { persons: {}, places: {}, subjects: {}, languages: {} },
            meta: newData.meta || {},
            placeAggregation: newData.placeAggregation || {}
        };

        this._filtersDirty = true;
        this.notify('data');
    }

    /**
     * Update filters
     * @param {Object} filterUpdates - Partial filter object
     */
    updateFilters(filterUpdates) {
        this.filters = {
            ...this.filters,
            ...filterUpdates,
            quality: {
                ...this.filters.quality,
                ...(filterUpdates.quality || {})
            }
        };

        // A link can name a partner beside a person without own letters; there is no exchange to narrow
        if (this.filters.partner && this.isOnlyMentioned(this.filters.person)) this.filters.partner = null;

        // Without own letters the person already stands for the letters that mention them; a second
        // mention beside it would only empty the selection
        if (this.filters.mention && this.isOnlyMentioned(this.filters.person)) {
            if (filterUpdates.person) this.filters.mention = null;
            else this.filters.person = null;
        }

        // When restoring an ambiguous link, the explicit off-axis bin wins. An ordinary
        // year picked afterwards releases that bin; other filters keep their selection.
        if (this.filters.temporal?.undated && this.filters.year != null) {
            if (filterUpdates.temporal?.undated) this.filters.year = null;
            else this.filters.temporal = null;
        }
        this._filtersDirty = true;
        this.notify('filters');
    }

    /**
     * Reset all filters to defaults
     */
    resetFilters() {
        this.filters = {
            temporal: null,
            languages: null,
            person: null,
            partner: null,
            year: null,
            mention: null,
            subject: null,
            place: null,
            receiving: null,
            features: null,
            quality: {
                preciseDates: false,
                knownPersons: false,
                locatedPlaces: false
            }
        };

        this._filtersDirty = true;
        this.notify('filters');
    }

    /**
     * Update UI state
     * @param {Object} uiUpdates - Partial UI object
     */
    updateUI(uiUpdates) {
        this.ui = {
            ...this.ui,
            ...uiUpdates
        };

        this.notify('ui');
    }

    /**
     * Get filtered letters (cached)
     * @returns {Array} Filtered letters
     */
    getFilteredLetters() {
        if (!this._filtersDirty && this._filteredLetters) {
            return this._filteredLetters;
        }

        // Apply all filters
        this._filteredLetters = this.filterLetters(this.filters);

        this._filtersDirty = false;
        return this._filteredLetters;
    }

    /**
     * Letters matching an arbitrary filter set, uncached. The sidebar uses it to count
     * languages under all other active filters.
     * @param {Object} filters - Same shape as this.filters
     * @returns {Array} Matching letters
     */
    filterLetters(filters) {
        // A person without own letters stands for the letters that mention that person, so every view,
        // the list and the export show them like the letters of a correspondent
        const applied = this.isOnlyMentioned(filters.person)
            ? { ...filters, person: null, partner: null, mention: filters.person } : filters;
        const { letters } = this.data;
        const keyed = applied.mention ? { ...applied, mentionKey: mentionKeyIn(letters) } : applied;
        return letters.filter(letter => matchesLetterFilters(letter, keyed));
    }

    /**
     * Persons whom the letters only mention, from all letters, computed once per dataset
     * @returns {Map<string, {key: string, person: Object, letters: number}>}
     */
    getOnlyMentioned() {
        const { letters } = this.data;
        if (this._onlyMentioned?.letters !== letters) this._onlyMentioned = { letters, persons: onlyMentioned(letters) };
        return this._onlyMentioned.persons;
    }

    isOnlyMentioned(key) {
        return Boolean(key) && this.getOnlyMentioned().has(key);
    }

    /**
     * Get all letters (unfiltered)
     * @returns {Array} All letters
     */
    getAllLetters() {
        return this.data.letters;
    }

    /**
     * Get data indices
     * @returns {Object} Indices
     */
    getIndices() {
        return this.data.indices;
    }

    /**
     * Get metadata
     * @returns {Object} Meta
     */
    getMeta() {
        return this.data.meta;
    }

    /**
     * Get place aggregation
     * @returns {Object} Place aggregation
     */
    getPlaceAggregation() {
        return this.data.placeAggregation;
    }

    /**
     * Export view and every filter to URL parameters. fromURLParams reads the same names, so
     * a shared link restores the exact letter set.
     * Names: view, undated=1 | yearMin+yearMax, langs (comma list, empty = no language selected),
     * year, person, partner, mention, subject, place, receiving, precise=1, known=1, located=1, feat, drawer=1
     * @returns {URLSearchParams} URL params
     */
    toURLParams() {
        const params = new URLSearchParams();

        // Current view
        if (this.ui.currentView) {
            params.set('view', this.ui.currentView);
        }
        if (this.ui.drawerOpen) params.set('drawer', '1');

        // Temporal filter
        if (this.filters.temporal?.undated) {
            params.set('undated', '1');
        } else if (this.filters.temporal) {
            params.set('yearMin', this.filters.temporal.min);
            params.set('yearMax', this.filters.temporal.max);
        }

        if (this.filters.year != null) params.set('year', this.filters.year);

        // Language filter
        if (this.filters.languages) {
            params.set('langs', this.filters.languages.join(','));
        }

        // Person filter
        if (this.filters.person) {
            params.set('person', this.filters.person);
            if (this.filters.partner) params.set('partner', this.filters.partner);
        }

        if (this.filters.mention) params.set('mention', this.filters.mention);

        // Subject filter
        if (this.filters.subject) {
            params.set('subject', this.filters.subject);
        }

        // Place filter
        if (this.filters.place) {
            params.set('place', this.filters.place);
        }
        if (this.filters.receiving) params.set('receiving', this.filters.receiving);

        // Quality filters
        if (this.filters.quality?.preciseDates) params.set('precise', '1');
        if (this.filters.quality?.knownPersons) params.set('known', '1');
        if (this.filters.quality?.locatedPlaces) params.set('located', '1');
        if (this.filters.features?.length) params.set('feat', this.filters.features.join(','));

        return params;
    }

    /**
     * Load view and filters from URL parameters written by toURLParams. The URL describes the
     * complete filter state: a filter missing from it is reset, so the round trip is exact.
     * @param {URLSearchParams} params - URL params
     */
    fromURLParams(params) {
        const view = params.get('view');
        this.updateUI({ ...(view ? { currentView: view } : {}), drawerOpen: params.get('drawer') === '1' });

        // A year range needs both ends as integers; anything else means no time filter
        let temporal = null;
        const yearMin = parseInt(params.get('yearMin'), 10);
        const yearMax = parseInt(params.get('yearMax'), 10);
        if (params.get('undated') === '1') {
            temporal = { undated: true };
        } else if (Number.isInteger(yearMin) && Number.isInteger(yearMax)) {
            temporal = { min: yearMin, max: yearMax };
        }

        // An empty langs parameter is a deliberate empty selection, not a missing filter
        let languages = null;
        if (params.has('langs')) {
            const langs = params.get('langs');
            languages = langs ? langs.split(',') : [];
        }

        // Links shared before ADR-001 named a place without GeoNames id as name:<Ort>; placeKey
        // keys such a place by its bare name, so the prefix is dropped to keep old links working
        const place = normalizePlaceKey(params.get('place'));

        // Unknown tokens are dropped, so a hand-edited link cannot name a filter that does not exist
        const featureKeys = (params.get('feat') || '').split(',').filter(key => LETTER_FEATURES.some(f => f.key === key));
        const features = featureKeys.length ? featureKeys : null;

        // A partner means something only beside a person: the letters between the two
        const person = params.get('person') || null;
        const year = parseInt(params.get('year'), 10);
        this.updateFilters({
            temporal,
            year: Number.isInteger(year) ? year : null,
            languages,
            person,
            partner: person && params.get('partner') !== person ? params.get('partner') || null : null,
            mention: params.get('mention') || null,
            subject: params.get('subject') || null,
            place,
            receiving: normalizePlaceKey(params.get('receiving')),
            features,
            quality: {
                preciseDates: params.get('precise') === '1',
                knownPersons: params.get('known') === '1',
                locatedPlaces: params.get('located') === '1'
            }
        });
    }
}

// Singleton instance
export const state = new AppState();
