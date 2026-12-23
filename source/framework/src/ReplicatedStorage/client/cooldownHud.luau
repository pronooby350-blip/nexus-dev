--!strict
-- The cooldown list on the right side. A new move needs one line in LABELS.
local CooldownHud = {}

local LABELS: { [string]: string } = {
	shoot = "Shot",
	dribble = "Dribble",
	tackle = "Tackle",
	dashFront = "Dash",
	dashSide = "Side dash",
	flick = "Rainbow flick",
	directShot = "Direct Shot",
	flowShot = "Direct Shot (Flow)",
}

type Row = { frame: Frame, fill: Frame, text: TextLabel, ends: number, length: number }
local rows: { [string]: Row } = {}
local list = Instance.new("Frame")

function CooldownHud.Mount(gui: ScreenGui)
	list.Name = "Cooldowns"
	list.AnchorPoint = Vector2.new(1, 0.5)
	list.Position = UDim2.new(1, -12, 0.4, 0)
	list.Size = UDim2.fromOffset(150, 220)
	list.BackgroundTransparency = 1
	local layout = Instance.new("UIListLayout")
	layout.Padding = UDim.new(0, 5)
	layout.VerticalAlignment = Enum.VerticalAlignment.Center
	layout.Parent = list
	list.Parent = gui
end

function CooldownHud.IsReady(key: string): boolean
	local row = rows[key]
	return not row or os.clock() >= row.ends
end

function CooldownHud.Start(key: string, seconds: number)
	local label = LABELS[key]
	if not label then
		return
	end
	CooldownHud.Clear(key)
	local frame = Instance.new("Frame")
	frame.Size = UDim2.new(1, 0, 0, 26)
	frame.BackgroundColor3 = Color3.new(0, 0, 0)
	frame.BackgroundTransparency = 0.35
	frame.BorderSizePixel = 0
	local fill = Instance.new("Frame")
	fill.Size = UDim2.fromScale(1, 1)
	fill.BackgroundColor3 = Color3.fromRGB(77, 155, 255)
	fill.BackgroundTransparency = 0.5
	fill.BorderSizePixel = 0
	fill.Parent = frame
	local text = Instance.new("TextLabel")
	text.Size = UDim2.fromScale(1, 1)
	text.BackgroundTransparency = 1
	text.TextColor3 = Color3.new(1, 1, 1)
	text.TextSize = 14
	text.Font = Enum.Font.GothamBold
	text.Text = label
	text.Parent = frame
	frame.Parent = list
	rows[key] = { frame = frame, fill = fill, text = text, ends = os.clock() + seconds, length = seconds }
end

function CooldownHud.Clear(key: string?)
	for name, row in rows do
		if key == nil or key == name then
			row.frame:Destroy()
			rows[name] = nil
		end
	end
end

-- The move is not ready yet: show it for a moment in red.
function CooldownHud.Deny(key: string)
	local row = rows[key]
	if row then
		row.fill.BackgroundColor3 = Color3.fromRGB(255, 70, 70)
		task.delay(0.15, function()
			row.fill.BackgroundColor3 = Color3.fromRGB(77, 155, 255)
		end)
	end
end

function CooldownHud.Update()
	for key, row in rows do
		local left = row.ends - os.clock()
		if left <= 0 then
			CooldownHud.Clear(key)
		else
			row.fill.Size = UDim2.fromScale(math.clamp(left / row.length, 0, 1), 1)
			row.text.Text = string.format("%s  %.1f", LABELS[key], left)
		end
	end
end

return CooldownHud
