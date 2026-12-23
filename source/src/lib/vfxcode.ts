export interface Params { color: string; intensity: number; duration: number; density: number; speed: number }
export const DEFAULTS: Params = { color: '#4c82ff', intensity: 1, duration: 1, density: 1, speed: 1 };
const n = (x: number) => String(Math.round(x * 100) / 100);
export function luauFor(fx: string, p: Params): string {
  const c = [1, 3, 5].map(i => parseInt(p.color.slice(i, i + 2), 16)).join(', ');
  const emitter = (rate: string, body: string) => `local function newEmitter(parent: Instance): ParticleEmitter
	local emitter = Instance.new("ParticleEmitter")
	emitter.Color = ColorSequence.new(COLOR)
	emitter.LightEmission = 1
	emitter.Rate = ${rate}
${body}
	emitter.Parent = parent
	return emitter
end`;
  const size = (a: number, b: number) => `	emitter.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, ${n(a)}), NumberSequenceKeypoint.new(1, ${n(b)}) })\n	emitter.Transparency = NumberSequence.new(0, 1)`;
  const B: Record<string, { extra?: string; helpers: string; play: string }> = {
    'fx-aura': { helpers: emitter(n(42 * p.density), `${size(.6 * p.intensity, 0)}
	emitter.Lifetime = NumberRange.new(${n(.5 * p.duration)}, ${n(1 * p.duration)})
	emitter.Speed = NumberRange.new(${n(3 * p.speed)}, ${n(6 * p.speed)})
	emitter.EmissionDirection = Enum.NormalId.Top
	emitter.SpreadAngle = Vector2.new(12, 12)
	emitter.LockedToPart = false`), play: `	local emitter = newEmitter(root)
	local light = Instance.new("PointLight")
	light.Color = COLOR
	light.Brightness = ${n(2 * p.intensity)}
	light.Range = 14
	light.Parent = root
	task.wait(4)
	emitter.Enabled = false --> Lets the last particles fade.
	light:Destroy()
	Debris:AddItem(emitter, 3)` },
    'fx-impact': { helpers: emitter('0', `${size(.7 * p.intensity, 0)}
	emitter.Lifetime = NumberRange.new(${n(.15 * p.duration)}, ${n(.5 * p.duration)})
	emitter.Speed = NumberRange.new(${n(10 * p.speed)}, ${n(34 * p.speed)})
	emitter.Drag = 5
	emitter.SpreadAngle = Vector2.new(180, 180)`), play: `	local point = Instance.new("Attachment")
	point.Position = Vector3.new(0, 0, -4)
	point.Parent = root
	newEmitter(point):Emit(${Math.max(1, Math.round(50 * p.density))})
	local light = Instance.new("PointLight")
	light.Color = COLOR
	light.Brightness = ${n(8 * p.intensity)}
	light.Parent = point
	TweenService:Create(light, TweenInfo.new(${n(.2 * p.duration)}), { Brightness = 0 }):Play()
	Debris:AddItem(point, 3)` },
    'fx-trail': { helpers: '', play: `	local top = Instance.new("Attachment")
	top.Position = Vector3.new(0, ${n(1.3 * p.intensity)}, 0)
	top.Parent = root
	local bottom = Instance.new("Attachment")
	bottom.Position = Vector3.new(0, ${n(-1.3 * p.intensity)}, 0)
	bottom.Parent = root
	local trail = Instance.new("Trail")
	trail.Attachment0 = top
	trail.Attachment1 = bottom
	trail.Color = ColorSequence.new(COLOR)
	trail.LightEmission = 1
	trail.Lifetime = ${n(.35 * p.duration)}
	trail.Transparency = NumberSequence.new(${n(Math.max(0, .5 - .3 * p.intensity))}, 1)
	trail.Parent = root
	root.AssemblyLinearVelocity = root.CFrame.LookVector * ${n(80 * p.speed)} --> A simple push for testing.
	task.wait(${n(.3 * p.duration)})
	trail.Enabled = false
	Debris:AddItem(trail, 2)
	Debris:AddItem(top, 2)
	Debris:AddItem(bottom, 2)` },
    'fx-ring': { helpers: '', play: `	for index = 1, ${Math.max(1, Math.min(5, Math.round(2 * p.density)))} do
		local ring = Instance.new("Part")
		ring.Shape = Enum.PartType.Cylinder
		ring.Anchored = true
		ring.CanCollide = false
		ring.CanQuery = false
		ring.CastShadow = false
		ring.Material = Enum.Material.Neon
		ring.Color = COLOR
		ring.Transparency = 0.3
		ring.Size = Vector3.new(0.15, 1, 1)
		ring.CFrame = CFrame.new(root.Position - Vector3.new(0, 2.8, 0)) * CFrame.Angles(0, 0, math.rad(90)) --> Lays the cylinder flat.
		ring.Parent = workspace
		local width = ${n(26 * p.intensity)} - index * 3
		TweenService:Create(ring, TweenInfo.new(${n(.6 * p.duration)}, Enum.EasingStyle.Quint), {
			Size = Vector3.new(0.05, width, width),
			Transparency = 1,
		}):Play()
		Debris:AddItem(ring, ${n(.6 * p.duration + .5)})
		task.wait(${n(.12 / p.speed)})
	end` },
    'fx-fire': { helpers: emitter(n(70 * p.density), `${size(2 * p.intensity, .2)}
	emitter.Lifetime = NumberRange.new(${n(.4 * p.duration)}, ${n(.9 * p.duration)})
	emitter.Speed = NumberRange.new(${n(4 * p.speed)}, ${n(9 * p.speed)})
	emitter.EmissionDirection = Enum.NormalId.Top
	emitter.SpreadAngle = Vector2.new(14, 14)
	emitter.RotSpeed = NumberRange.new(-120, 120)`), play: `	local base = Instance.new("Part")
	base.Anchored = true
	base.CanCollide = false
	base.Transparency = 1
	base.Size = Vector3.new(3, 0.2, 3)
	base.CFrame = root.CFrame * CFrame.new(0, -2.8, -8)
	base.Parent = workspace
	local emitter = newEmitter(base)
	local light = Instance.new("PointLight")
	light.Color = COLOR
	light.Brightness = ${n(3 * p.intensity)}
	light.Range = 18
	light.Parent = base
	task.wait(5)
	emitter.Enabled = false
	light:Destroy()
	Debris:AddItem(base, 3)` },
    'fx-lightning': { helpers: `local function segment(from: Vector3, to: Vector3)
	local part = Instance.new("Part")
	part.Anchored = true
	part.CanCollide = false
	part.CanQuery = false
	part.CastShadow = false
	part.Material = Enum.Material.Neon
	part.Color = COLOR
	part.Size = Vector3.new(${n(.4 * p.intensity)}, ${n(.4 * p.intensity)}, (to - from).Magnitude)
	part.CFrame = CFrame.lookAt((from + to) / 2, to)
	part.Parent = workspace
	TweenService:Create(part, TweenInfo.new(${n(.25 * p.duration)}), { Transparency = 1 }):Play()
	Debris:AddItem(part, ${n(.25 * p.duration + .2)})
end

local function bolt(from: Vector3, to: Vector3)
	local last = from
	for index = 1, 12 do
		local point = from:Lerp(to, index / 12)
		if index < 12 then
			point += Vector3.new(random:NextNumber(-3, 3), random:NextNumber(-1, 1), random:NextNumber(-3, 3))
		end
		segment(last, point)
		last = point
	end
end`, extra: 'local random = Random.new()\n', play: `	local target = root.Position + root.CFrame.LookVector * 12 - Vector3.new(0, 3, 0)
	for _ = 1, ${Math.max(1, Math.round(3 * p.density))} do
		bolt(target + Vector3.new(0, 45, 0), target)
		task.wait(${n(.07 / p.speed)})
	end` },
    'fx-screen': { helpers: '', extra: 'local Lighting = game:GetService("Lighting")\n', play: `	local color = Instance.new("ColorCorrectionEffect")
	color.Parent = Lighting
	local hush = TweenService:Create(color, TweenInfo.new(${n(.5 / p.speed)}), { Saturation = ${n(-Math.min(1, .9 * p.intensity))}, Contrast = ${n(.15 * p.intensity)} })
	hush:Play()
	hush.Completed:Wait()
	color.TintColor = COLOR
	color.Brightness = ${n(Math.min(1, .55 * p.intensity))} --> The flash. Keep it short and never repeat it quickly.
	color.Saturation = 0
	TweenService:Create(color, TweenInfo.new(${n(.5 * p.duration)}), { Brightness = 0, Contrast = 0, TintColor = Color3.new(1, 1, 1) }):Play()
	Debris:AddItem(color, ${n(.5 * p.duration + .5)})` },
    'fx-shake': { helpers: '', extra: 'local RunService = game:GetService("RunService")\n', play: `	local trauma = ${n(Math.min(1, .8 * p.intensity))}
	RunService:BindToRenderStep("LabShake", Enum.RenderPriority.Camera.Value + 1, function(dt)
		trauma = math.max(0, trauma - dt / ${n(1.2 * p.duration)})
		local time, power = os.clock() * ${n(18 * p.speed)}, trauma * trauma * math.rad(6)
		local camera = workspace.CurrentCamera
		camera.CFrame *= CFrame.Angles(math.noise(time, 0) * power, math.noise(time, 10) * power, math.noise(time, 20) * power)
		if trauma == 0 then
			RunService:UnbindFromRenderStep("LabShake")
		end
	end)` },
  };
  const q = B[fx]; const body = q.helpers + q.play; const use = (s: string) => body.includes(s);
  return `-- Settings from the Nexus Dev VFX lab. Press V to play.
local UserInputService = game:GetService("UserInputService")
${use('TweenService') ? 'local TweenService = game:GetService("TweenService")\n' : ''}${use('Debris') ? 'local Debris = game:GetService("Debris")\n' : ''}${q.extra || ''}
${use('COLOR') ? `local COLOR = Color3.fromRGB(${c})\n` : ''}${use('root') ? 'local root = script.Parent:WaitForChild("HumanoidRootPart") :: BasePart\n' : ''}local busy = false
${q.helpers ? '\n' + q.helpers + '\n' : ''}
local function play()
${q.play}
end

UserInputService.InputBegan:Connect(function(input, typing)
	if typing or busy or input.KeyCode ~= Enum.KeyCode.V then
		return
	end
	busy = true
	play()
	busy = false
end)
`.replace(/ --> /g, ' -- ');
}
