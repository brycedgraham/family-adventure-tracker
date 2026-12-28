export type Season = 'spring' | 'summer' | 'fall' | 'winter';
export type CostLevel = 'free' | 'low' | 'moderate' | 'high';

export interface Activity {
	id: number;
	slug: string;
	name: string;
	icon: string | null;
	color: string | null;
}

export interface Place {
	id: string;
	name: string;
	description: string | null;
	address: string | null;
	latitude: number | null;
	longitude: number | null;
	drive_time_minutes: number | null;
	drive_distance_miles: number | null;
	kid_friendly_level: number;
	kid_notes: string | null;
	difficulty_level: number;
	has_restrooms: boolean;
	has_water_wading: boolean;
	has_shade: boolean;
	has_cell_service: boolean;
	seasonality: Season[];
	winter_closure: boolean;
	seasonal_notes: string | null;
	cost_level: CostLevel | null;
	rating: number | null;
	is_favorite: boolean;
	external_url: string | null;
	created_at: string;
	updated_at: string;
	activities: Activity[];
	photos: PlacePhoto[];
	last_visited_at: string | null;
	last_visit_conditions: string | null;
}

export interface PlacePhoto {
	id: string;
	place_id: string;
	filename: string;
	thumbnail_filename: string;
	caption: string | null;
	is_cover: boolean;
	taken_at: string | null;
	created_at: string;
}

export interface VisitLog {
	id: string;
	place_id: string;
	visited_at: string;
	conditions: string | null;
	notes: string | null;
	created_at: string;
}

export interface PlaceFilters {
	max_drive_time: number | null;
	activities: string[];
	activity_match: 'any' | 'all';
	min_kid_friendly: number | null;
	max_difficulty: number | null;
	has_restrooms: boolean;
	has_water_wading: boolean;
	has_shade: boolean;
	has_cell_service: boolean;
	seasons: Season[];
	hide_winter_closures: boolean;
	cost_levels: CostLevel[];
	q: string;
	favorites_only: boolean;
	sort: 'drive_time' | 'rating' | 'recently_added' | 'least_recently_visited';
}
