--!strict
-- Everything else on the screen: score, move slots, flow bar, charge bar, messages and touch buttons.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local CharactersInfo = require(ReplicatedStorage.Shared.CharactersInfo)

local hud = {}
local player = Players.LocalPlayer
local FALLBACK = "Isagi"

local gui = Instance.new("ScreenGui")
gui.Name = "SoccerHud"
gui.ResetOnSpawn = false
hud.gui = gui

local function make(class: string, props: { [string]: any }): any
	local item = Instance.new(class) :: any
	for key, value in props do
		if key ~= "Parent" then
			item[key] = value
		end
	end
	if props.Parent then
		item.Parent = props.Parent
	end
	return item
end

local function label(props: { [string]: any }): TextLabel
	local base: { [string]: any } = { BackgroundTransparency = 1, TextColor3 = Color3.new(1, 1, 1), Font = Enum.Font.GothamBold, TextSize = 18, TextStrokeTransparency = 0.6 }
	for key, value in props do
		base[key] = value
	end
	return make("TextLabel", base)
end

local score = label({ Name = "Score", AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 8), Size = UDim2.fromOffset(220, 34), TextSize = 26, RichText = true, Parent = gui })
local notice = label({ Name = "Notice", AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.25), Size = UDim2.fromScale(0.9, 0.12), TextScaled = true, Text = "", Parent = gui })
local bar = make("Frame", { Name = "FlowBar", AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -12), Size = UDim2.fromOffset(300, 22), BackgroundColor3 = Color3.new(0, 0, 0), BackgroundTransparency = 0.35, BorderSizePixel = 0, Parent = gui })
local fill = make("Frame", { Size = UDim2.fromScale(0, 1), BorderSizePixel = 0, Parent = bar })
local flowText = label({ Size = UDim2.fromScale(1, 1), TextSize = 14, Text = "", Parent = bar })
local slots = make("Frame", { Name = "Slots", AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -42), Size = UDim2.fromOffset(300, 46), BackgroundTransparency = 1, Parent = gui })
make("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, HorizontalAlignment = Enum.HorizontalAlignment.Center, Padding = UDim.new(0, 6), Parent = slots })
local charge = make("Frame", { Name = "Charge", AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.62), Size = UDim2.fromOffset(160, 10), BackgroundColor3 = Color3.new(0, 0, 0), BackgroundTransparency = 0.4, BorderSizePixel = 0, Visible = false, Parent = gui })
local chargeFill = make("Frame", { Size = UDim2.fromScale(0, 1), BackgroundColor3 = Color3.fromRGB(255, 212, 64), BorderSizePixel = 0, Parent = charge })

local function info(): CharactersInfo.Info
	return CharactersInfo[tostring(player:GetAttribute("Style"))] or CharactersInfo[FALLBACK]
end

local function number(from: Instance, name: string): number
	local value = from:GetAttribute(name)
	return if typeof(value) == "number" then value else 0
end

function hud.score()
	score.Text = string.format('<font color="#ff6058">RED %d</font>  -  <font color="#4d9bff">%d BLUE</font>', number(workspace, "ScoreRed"), number(workspace, "ScoreBlue"))
end

function hud.flow()
	local amount, style = number(player, "FlowBar"), info()
	fill.Size = UDim2.fromScale(amount / 100, 1)
	fill.BackgroundColor3 = style.FlowColor
	flowText.Text = if amount >= 100 then style.FlowName .. "  [G]" else string.format("%d%%", amount)
end

function hud.slots(onUse: (slot: string) -> ())
	for _, item in slots:GetChildren() do
		if item:IsA("TextButton") then
			item:Destroy()
		end
	end
	for slot, move in info().Moveset do
		local button = make("TextButton", { Name = slot, Size = UDim2.fromOffset(140, 46), BackgroundColor3 = Color3.new(0, 0, 0), BackgroundTransparency = 0.35, BorderSizePixel = 0, TextColor3 = Color3.new(1, 1, 1), Font = Enum.Font.GothamBold, TextSize = 14, Text = move.Key .. "   " .. move.Name, Parent = slots })
		button.Activated:Connect(function()
			onUse(slot)
		end)
	end
end

function hud.charge(amount: number?)
	charge.Visible = amount ~= nil
	chargeFill.Size = UDim2.fromScale(amount or 0, 1)
end

local count = 0
function hud.say(text: string, seconds: number)
	count += 1
	local mine = count
	notice.Text = text
	task.delay(seconds, function()
		if count == mine then
			notice.Text = ""
		end
	end)
end

-- Big buttons for phones. The names match the ones in the guide.
function hud.touch(onDown: (name: string) -> (), onUp: (name: string) -> ()): TextButton
	local size = 74
	-- The jump button is bigger on tablets, so everything moves further out.
	local view = workspace.CurrentCamera.ViewportSize
	local spread = if math.min(view.X, view.Y) > 500 then 1.7 else 1
	local places: { [string]: Vector2 } = { KICK = Vector2.new(-95, -170), TACKLE = Vector2.new(-180, -110), DASH = Vector2.new(-180, -195) }
	local buttons: { [string]: TextButton } = {}
	for name, at in places do
		local button: TextButton = make("TextButton", { Name = name, Text = name, AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.new(1, at.X * spread, 1, at.Y * spread), Size = UDim2.fromOffset(size, size), BackgroundColor3 = Color3.new(0, 0, 0), BackgroundTransparency = 0.35, TextColor3 = Color3.new(1, 1, 1), Font = Enum.Font.GothamBold, TextSize = 14, Parent = gui })
		make("UICorner", { CornerRadius = UDim.new(1, 0), Parent = button })
		button.InputBegan:Connect(function(input: InputObject)
			if input.UserInputType == Enum.UserInputType.Touch then
				onDown(name)
				-- The finger may slide off the button, so listen to the touch itself.
				local connection: RBXScriptConnection
				connection = input.Changed:Connect(function()
					if input.UserInputState == Enum.UserInputState.End or input.UserInputState == Enum.UserInputState.Cancel then
						connection:Disconnect()
						onUp(name)
					end
				end)
			end
		end)
		buttons[name] = button
	end
	return buttons.TACKLE
end

return hud
