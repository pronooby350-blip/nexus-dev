--!strict
-- The match rules without any Roblox objects: cooldowns, stuns, windows and flow. Times come from outside, so this can be tested.
local Rules = {}
Rules.__index = Rules

type Row = { ready: { [string]: number }, stunned: number, dodge: number, safe: number, flow: number, flowEnds: number, tokens: number, asked: number, charge: number? }
type Fields = { rows: { [any]: Row }, mult: number }
export type Rules = typeof(setmetatable({} :: Fields, Rules))

local RATE, BURST = 20, 30

function Rules.new(mult: number): Rules
	return setmetatable({ rows = {}, mult = mult }, Rules)
end

function Rules.row(self: Rules, who: any): Row
	local r = self.rows[who]
	if not r then
		local new: Row = { ready = {}, stunned = 0, dodge = 0, safe = 0, flow = 0, flowEnds = 0, tokens = BURST, asked = 0, charge = nil }
		self.rows[who] = new
		return new
	end
	return r
end

function Rules.forget(self: Rules, who: any)
	self.rows[who] = nil
end

-- Stops anyone who fires remotes far faster than a person can press keys.
function Rules.allow(self: Rules, who: any, now: number): boolean
	local r = self:row(who)
	r.tokens = math.min(BURST, r.tokens + (now - r.asked) * RATE)
	r.asked = now
	if r.tokens < 1 then
		return false
	end
	r.tokens -= 1
	return true
end

function Rules.isReady(self: Rules, who: any, name: string, now: number): boolean
	return now >= (self:row(who).ready[name] or 0)
end

function Rules.setCooldown(self: Rules, who: any, name: string, seconds: number, now: number): number
	local real = seconds * self.mult
	self:row(who).ready[name] = now + real
	return real
end

function Rules.clearCooldowns(self: Rules, who: any)
	table.clear(self:row(who).ready)
end

-- A short stun never cuts a longer one short.
function Rules.stun(self: Rules, who: any, seconds: number, now: number): number
	local r = self:row(who)
	r.stunned = math.max(r.stunned, now + seconds)
	r.charge = nil
	return r.stunned
end

function Rules.unstun(self: Rules, who: any)
	self:row(who).stunned = 0
end

function Rules.isStunned(self: Rules, who: any, now: number): boolean
	return now < self:row(who).stunned
end

function Rules.startCharge(self: Rules, who: any, now: number)
	self:row(who).charge = now
end

-- How full the shot is, from 0 to 1. The server measures the time itself, so nobody can claim a full charge.
function Rules.endCharge(self: Rules, who: any, asked: number, full: number, now: number): number
	local r = self:row(who)
	local started = r.charge
	r.charge = nil
	if not started then
		return 0
	end
	return math.clamp(math.min(asked, (now - started + 0.1) / full), 0, 1)
end

-- What a tackle does to the player with the ball.
function Rules.tackleResult(self: Rules, victim: any, now: number): "steal" | "countered" | "safe"
	local r = self:row(victim)
	if now < r.dodge then
		return "countered"
	elseif now < r.safe then
		return "safe"
	end
	return "steal"
end

function Rules.inFlow(self: Rules, who: any, now: number): boolean
	return now < self:row(who).flowEnds
end

function Rules.addFlow(self: Rules, who: any, amount: number, now: number)
	local r = self:row(who)
	if now >= r.flowEnds then
		r.flow = math.clamp(r.flow + amount, 0, 100)
	end
end

function Rules.startFlow(self: Rules, who: any, seconds: number, now: number): boolean
	local r = self:row(who)
	if r.flow < 100 or now < r.flowEnds then
		return false
	end
	r.flowEnds = now + seconds
	return true
end

function Rules.endFlow(self: Rules, who: any)
	local r = self:row(who)
	r.flow = 0
	r.flowEnds = 0
end

-- The bar for the screen. While in flow it runs down.
function Rules.flowBar(self: Rules, who: any, seconds: number, now: number): number
	local r = self:row(who)
	if r.flowEnds > 0 then
		return math.clamp((r.flowEnds - now) / seconds * 100, 0, 100)
	end
	return r.flow
end

-- Turns a direction from a client into a safe one, or nil. Never trust its length.
function Rules.cleanAim(aim: unknown, maxPitch: number): Vector3?
	if typeof(aim) ~= "Vector3" then
		return nil
	end
	local size = aim.Magnitude
	if size ~= size or size < 0.01 or size > 1e4 then
		return nil
	end
	local unit = aim / size
	local flat = Vector3.new(unit.X, 0, unit.Z)
	if flat.Magnitude < 0.01 then
		return nil
	end
	local y = math.clamp(unit.Y, 0, maxPitch)
	return (flat.Unit * math.sqrt(1 - y * y) + Vector3.new(0, y, 0)).Unit
end

function Rules.cleanNumber(n: unknown, low: number, high: number): number?
	if typeof(n) ~= "number" or n ~= n then
		return nil
	end
	return math.clamp(n, low, high)
end

return Rules
