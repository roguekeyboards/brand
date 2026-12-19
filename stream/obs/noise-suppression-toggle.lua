-- Toggles the mic's noise suppression from a hotkey, so a macropad key can switch between talking
-- (suppression on) and keyboard sound tests (suppression off) without a second mic source.
--
-- Install: OBS → Tools → Scripts → + → pick this file. Then bind "Toggle mic noise suppression" in
-- Settings → Hotkeys. On macOS, OBS also needs Input Monitoring permission (System Settings → Privacy
-- & Security) for the hotkey to work while OBS isn't the front window.

obs = obslua

local source_name = 'Mic'
local filter_name = 'Noise Suppression'
local indicator_name = ''
local on_at_start = true
local hotkey_id = obs.OBS_INVALID_HOTKEY_ID

function script_description()
	return [[<b>Mic noise suppression toggle</b><br>
Adds a hotkey, "Toggle mic noise suppression", that turns the mic's noise suppression filter on and off.<br>
Optionally shows a source of your choice (a "sound test" badge, say) while the filter is off.]]
end

function script_properties()
	local props = obs.obs_properties_create()
	obs.obs_properties_add_text(props, 'source_name', 'Mic source', obs.OBS_TEXT_DEFAULT)
	obs.obs_properties_add_text(props, 'filter_name', 'Filter on it', obs.OBS_TEXT_DEFAULT)
	obs.obs_properties_add_text(props, 'indicator_name', 'Show this source while the filter is off (optional)',
		obs.OBS_TEXT_DEFAULT)
	obs.obs_properties_add_bool(props, 'on_at_start', 'Turn the filter back on when OBS starts')
	return props
end

function script_defaults(settings)
	obs.obs_data_set_default_string(settings, 'source_name', 'Mic')
	obs.obs_data_set_default_string(settings, 'filter_name', 'Noise Suppression')
	obs.obs_data_set_default_string(settings, 'indicator_name', '')
	obs.obs_data_set_default_bool(settings, 'on_at_start', true)
end

function script_update(settings)
	source_name = obs.obs_data_get_string(settings, 'source_name')
	filter_name = obs.obs_data_get_string(settings, 'filter_name')
	indicator_name = obs.obs_data_get_string(settings, 'indicator_name')
	on_at_start = obs.obs_data_get_bool(settings, 'on_at_start')
	sync_indicator()
end

-- Calls fn(filter) with the mic's filter, if both exist, and releases them afterwards. Quiet skips the
-- warning, for calls made before OBS has loaded the sources.
local function with_filter(fn, quiet)
	local source = obs.obs_get_source_by_name(source_name)
	if source == nil then
		if not quiet then
			obs.script_log(obs.LOG_WARNING, 'No source named "' .. source_name .. '"')
		end
		return
	end
	local filter = obs.obs_source_get_filter_by_name(source, filter_name)
	if filter == nil then
		if not quiet then
			obs.script_log(obs.LOG_WARNING, 'No filter named "' .. filter_name .. '" on "' .. source_name .. '"')
		end
	else
		fn(filter)
		obs.obs_source_release(filter)
	end
	obs.obs_source_release(source)
end

-- Shows or hides the indicator source in every scene that has it.
local function show_indicator(visible)
	if indicator_name == '' then
		return
	end
	local scenes = obs.obs_frontend_get_scenes()
	if scenes == nil then
		return
	end
	for _, scene_source in ipairs(scenes) do
		local item = obs.obs_scene_find_source(obs.obs_scene_from_source(scene_source), indicator_name)
		if item ~= nil then
			obs.obs_sceneitem_set_visible(item, visible)
		end
	end
	obs.source_list_release(scenes)
end

function sync_indicator()
	with_filter(function(filter)
		show_indicator(not obs.obs_source_enabled(filter))
	end, true)
end

local function set_filter(enabled)
	with_filter(function(filter)
		obs.obs_source_set_enabled(filter, enabled)
		show_indicator(not enabled)
		obs.script_log(obs.LOG_INFO, filter_name .. (enabled and ' on' or ' off'))
	end)
end

local function toggle(pressed)
	if not pressed then
		return
	end
	with_filter(function(filter)
		set_filter(not obs.obs_source_enabled(filter))
	end)
end

-- Sources aren't loaded yet when the script is, so the start-up reset waits for OBS to finish loading.
local function on_event(event)
	if event == obs.OBS_FRONTEND_EVENT_FINISHED_LOADING then
		if on_at_start then
			set_filter(true)
		else
			sync_indicator()
		end
	end
end

function script_load(settings)
	hotkey_id = obs.obs_hotkey_register_frontend('rogue.toggle_noise_suppression',
		'Toggle mic noise suppression', toggle)
	local saved = obs.obs_data_get_array(settings, 'toggle_hotkey')
	obs.obs_hotkey_load(hotkey_id, saved)
	obs.obs_data_array_release(saved)
	obs.obs_frontend_add_event_callback(on_event)
end

function script_save(settings)
	local saved = obs.obs_hotkey_save(hotkey_id)
	obs.obs_data_set_array(settings, 'toggle_hotkey', saved)
	obs.obs_data_array_release(saved)
end
