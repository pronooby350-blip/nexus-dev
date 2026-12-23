--!strict
-- Text from one player to others must go through Roblox's filter. If the filter fails, nothing is shown.
local TextService = game:GetService("TextService")
local TextFilter = {}

function TextFilter.forEveryone(text: string, from: Player): string?
	local ok, result = pcall(function()
		return TextService:FilterStringAsync(text, from.UserId):GetNonChatStringForBroadcastAsync()
	end)
	return if ok then result else nil
end

return TextFilter
