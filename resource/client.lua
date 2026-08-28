--[[
    https://github.com/overextended/ox_lib

    This file is licensed under LGPL-3.0 or higher <https://www.gnu.org/licenses/lgpl-3.0.en.html>

    Copyright © 2025 Linden <https://github.com/thelindat>
]]

local settings = require 'resource.settings'

local _registerCommand = RegisterCommand

---@param commandName string
---@param callback fun(source, args, raw)
---@param restricted boolean?
function RegisterCommand(commandName, callback, restricted)
	_registerCommand(commandName, function(source, args, raw)
		if not restricted or lib.callback.await('ox_lib:checkPlayerAce', 100, ('command.%s'):format(commandName)) then
			callback(source, args, raw)
		end
	end)
end

RegisterNUICallback('getConfig', function(_, cb)
    local darkMode

    -- GetResourceKvpInt returns 0 (not nil) when the key was never set, so a
    -- separate marker KVP tracks whether the player has explicitly toggled
    -- dark mode via the /ox_lib settings menu. Until then, the ox:darkMode
    -- convar (set in server.cfg) is authoritative, defaulting to dark.
    if GetResourceKvpInt('dark_mode_set') == 1 then
        darkMode = GetResourceKvpInt('dark_mode') == 1
    else
        local convarValue = GetConvar('ox:darkMode', '1')
        if convarValue == 'true' or convarValue == '1' or convarValue == 'yes' then
            darkMode = true
        elseif convarValue == 'false' or convarValue == '0' or convarValue == 'no' then
            darkMode = false
        else
            local numValue = tonumber(convarValue)
            darkMode = numValue and numValue ~= 0 or true
        end
    end

    cb({
        primaryColor = GetConvar('ox:primaryColor', 'red'),
        primaryShade = GetConvarInt('ox:primaryShade', 8),
        darkMode = darkMode,
        disableAnimations = GetResourceKvpInt('disable_animations') == 1,
        -- Single source of truth with the /ox_lib settings menu and the
        -- native notification sound gate in notify.lua, so the web-side
        -- notification chime only plays when this is actually on.
        notificationAudio = settings.notification_audio
    })
end)

-- Debug command to check NUI focus state
RegisterCommand('checkfocus', function()
    local currentFocus = IsNuiFocused()
    local currentKeepInput = IsNuiFocusKeepingInput()
    local oxLibHasFocus = lib._oxLibHasFocus or false
    
    print("=== NUI Focus Debug ===")
    print(string.format("IsNuiFocused: %s", tostring(currentFocus)))
    print(string.format("IsNuiFocusKeepingInput: %s", tostring(currentKeepInput)))
    print(string.format("ox_lib has focus flag: %s", tostring(oxLibHasFocus)))
    print("=====================")
end, false)