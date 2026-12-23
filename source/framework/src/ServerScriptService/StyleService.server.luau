--!strict
-- Loads and saves each player's style. The style is the player attribute "Style".
local DataStoreService = game:GetService("DataStoreService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local CharactersInfo = require(ReplicatedStorage.Shared.CharactersInfo)

local DEFAULT_STYLE = "Isagi"
local TRIES = 3

local opened, store = pcall(function()
	return DataStoreService:GetDataStore("EquippedStyle")
end)
local saved: { [Player]: string } = {} -- What the store holds. Missing when loading failed, so nothing is overwritten.

local function try(job: () -> any): (boolean, any)
	for attempt = 1, TRIES do
		local ok, value = pcall(job)
		if ok then
			return true, value
		end
		if attempt == TRIES then
			warn("[StyleService]", value)
		else
			task.wait(attempt)
		end
	end
	return false, nil
end

local function onPlayer(player: Player)
	player:SetAttribute("Style", DEFAULT_STYLE)
	if not opened then
		return
	end
	local ok, value = try(function()
		return store:GetAsync(tostring(player.UserId))
	end)
	if ok and player.Parent then
		local style = if typeof(value) == "string" and CharactersInfo[value] then value else DEFAULT_STYLE
		saved[player] = style
		player:SetAttribute("Style", style)
	end
end

local function save(player: Player)
	local before, style = saved[player], player:GetAttribute("Style")
	saved[player] = nil
	if before and typeof(style) == "string" and style ~= before then
		try(function()
			store:SetAsync(tostring(player.UserId), style)
			return nil
		end)
	end
end

Players.PlayerAdded:Connect(onPlayer)
for _, player in Players:GetPlayers() do
	task.spawn(onPlayer, player)
end
Players.PlayerRemoving:Connect(save)
game:BindToClose(function()
	local left = 0
	for _, player in Players:GetPlayers() do
		left += 1
		task.spawn(function()
			save(player)
			left -= 1
		end)
	end
	while left > 0 do
		task.wait()
	end
end)
