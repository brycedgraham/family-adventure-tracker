import type { PlaceFilters, Season } from './types/types';

export const DEFAULT_FILTERS: PlaceFilters = {
	max_drive_time: null,
	activities: [],
	activity_match: 'any',
	min_kid_friendly: null,
	max_difficulty: null,
	has_restrooms: false,
	has_water_wading: false,
	has_shade: false,
	has_cell_service: false,
	seasons: [],
	hide_winter_closures: false,
	cost_levels: [],
	q: '',
	favorites_only: false,
	sort: 'drive_time'
};

export function parseFilters(params: URLSearchParams): PlaceFilters {
	const multi = (key: string) => params.getAll(key).filter(Boolean);
	const seasons = multi('season').filter((s): s is Season =>
		['spring', 'summer', 'fall', 'winter'].includes(s)
	);
	const cost_levels = multi('cost_level').filter((c): c is PlaceFilters['cost_levels'][number] =>
		['free', 'low', 'moderate', 'high'].includes(c)
	);
	const sortRaw = params.get('sort');
	return {
		max_drive_time: params.get('max_drive_time') ? Number(params.get('max_drive_time')) : null,
		activities: multi('activity'),
		activity_match: params.get('activity_match') === 'all' ? 'all' : 'any',
		min_kid_friendly: params.get('min_kid_friendly') ? Number(params.get('min_kid_friendly')) : null,
		max_difficulty: params.get('max_difficulty') ? Number(params.get('max_difficulty')) : null,
		has_restrooms: params.get('has_restrooms') === '1',
		has_water_wading: params.get('has_water_wading') === '1',
		has_shade: params.get('has_shade') === '1',
		has_cell_service: params.get('has_cell_service') === '1',
		seasons,
		hide_winter_closures: params.get('hide_winter_closures') === '1',
		cost_levels,
		q: params.get('q') ?? '',
		favorites_only: params.get('favorites_only') === '1',
		sort: (['drive_time', 'rating', 'recently_added', 'least_recently_visited'].includes(sortRaw ?? '')
			? sortRaw
			: 'drive_time') as PlaceFilters['sort']
	};
}

export function filtersToSearchParams(filters: PlaceFilters): URLSearchParams {
	const p = new URLSearchParams();
	if (filters.max_drive_time != null) p.set('max_drive_time', String(filters.max_drive_time));
	for (const a of filters.activities) p.append('activity', a);
	if (filters.activity_match === 'all') p.set('activity_match', 'all');
	if (filters.min_kid_friendly != null) p.set('min_kid_friendly', String(filters.min_kid_friendly));
	if (filters.max_difficulty != null) p.set('max_difficulty', String(filters.max_difficulty));
	if (filters.has_restrooms) p.set('has_restrooms', '1');
	if (filters.has_water_wading) p.set('has_water_wading', '1');
	if (filters.has_shade) p.set('has_shade', '1');
	if (filters.has_cell_service) p.set('has_cell_service', '1');
	for (const s of filters.seasons) p.append('season', s);
	if (filters.hide_winter_closures) p.set('hide_winter_closures', '1');
	for (const c of filters.cost_levels) p.append('cost_level', c);
	if (filters.q) p.set('q', filters.q);
	if (filters.favorites_only) p.set('favorites_only', '1');
	if (filters.sort !== 'drive_time') p.set('sort', filters.sort);
	return p;
}
