-- Runs the real framework files in the real Luau engine, with small stand-ins for the Roblox parts.
local V = {} ; local function v(x, y, z) return setmetatable({ X = x or 0, Y = y or 0, Z = z or 0 }, V) end
V.__index = function(s, k) if k == "Magnitude" then return math.sqrt(s.X ^ 2 + s.Y ^ 2 + s.Z ^ 2) elseif k == "Unit" then return s / s.Magnitude else return V[k] end end
V.__add = function(a, b) return v(a.X + b.X, a.Y + b.Y, a.Z + b.Z) end V.__sub = function(a, b) return v(a.X - b.X, a.Y - b.Y, a.Z - b.Z) end V.__unm = function(a) return v(-a.X, -a.Y, -a.Z) end V.__eq = function(a, b) return a.X == b.X and a.Y == b.Y and a.Z == b.Z end
V.__mul = function(a, b) if type(a) == "number" then a, b = b, a end if type(b) == "number" then return v(a.X * b, a.Y * b, a.Z * b) end return v(a.X * b.X, a.Y * b.Y, a.Z * b.Z) end V.__div = function(a, b) return v(a.X / b, a.Y / b, a.Z / b) end
function V.Dot(a, b) return a.X * b.X + a.Y * b.Y + a.Z * b.Z end function V.Cross(a, b) return v(a.Y * b.Z - a.Z * b.Y, a.Z * b.X - a.X * b.Z, a.X * b.Y - a.Y * b.X) end
local Vector3 = { new = v, zero = v(), one = v(1, 1, 1), yAxis = v(0, 1, 0) }
local env = setmetatable({ Vector3 = Vector3, Enum = setmetatable({}, { __index = function() return setmetatable({}, { __index = function(_, k) return k end }) end }), typeof = function(x) return if getmetatable(x) == V then "Vector3" else type(x) end }, { __index = getfenv() })
local function load(p) return compile(readfile(p), p, env)() end
local flight, net, config, Rules = load("src/ReplicatedStorage/ballFlight.luau"), load("src/ReplicatedStorage/net.luau"), load("src/ReplicatedStorage/config.luau"), load("src/ServerScriptService/BallServer/Rules.luau")
local n, bad = 0, 0 ; local function ok(name, c) n += 1 if not c then bad += 1 print("FAIL " .. name) end end
-- A floor at y = 0 and a wall at z = 50, tested for a ball of the real size.
local R = config.ball.radius
local function cast(from, path)
	local best, hit = 2, nil
	local function plane(gap, speed, normal) if speed < 0 and gap >= -0.001 then local t = gap / -speed if t <= 1 and t < best then best, hit = t, { position = from + path * math.max(t, 0), normal = normal } end end end
	plane(from.Y - R, path.Y, v(0, 1, 0)) plane(50 - R - from.Z, -path.Z, v(0, 0, -1)) return hit
end
local function sim(s, seconds, watch) for _ = 1, math.floor(seconds / config.ball.simStep) do s = flight.step(s, config.ball.simStep, config.ball, cast) if watch then watch(s) end end return s end
local low, high, far = 99, 0, -99 ; local s = sim({ position = v(0, 12, 0), velocity = v(), spin = 0 }, 12, function(x) low = math.min(low, x.position.Y) end)
ok("a dropped ball never sinks into the floor", low >= R - 0.01) ok("it comes to rest on the floor", s.velocity.Magnitude == 0 and math.abs(s.position.Y - R) < 0.15)
local peak, down = 0, false ; sim({ position = v(0, 12, 0), velocity = v(), spin = 0 }, 1.4, function(x) if x.position.Y < R + 0.5 then down = true elseif down then peak = math.max(peak, x.position.Y) end end) ok("it bounces, lower than before", peak > 3 and peak < 10)
sim({ position = v(0, 3, 0), velocity = v(0, 10, 190), spin = 0 }, 3, function(x) far = math.max(far, x.position.Z) end) ok("the hardest shot does not go through a wall", far <= 50 - R + 0.01 and far > 45)
local left, right = sim({ position = v(0, 3, -300), velocity = v(0, 20, 100), spin = 1 }, 1), sim({ position = v(0, 3, -300), velocity = v(0, 20, 100), spin = -1 }, 1) ok("spin bends the ball, the same both ways", math.abs(left.position.X) > 5 and math.abs(left.position.X + right.position.X) < 0.01)
-- BallClient sends 1 for D. Looking along -Z, right is +X.
ok("D bends it to the right", sim({ position = v(0, 3, 0), velocity = v(0, 20, -100), spin = 1 }, 0.5).position.X > 0)
local slow, fast = { position = v(0, 3, -300), velocity = v(20, 30, 40), spin = 0.5 }, nil ; fast = slow for _ = 1, 30 do slow = flight.step(slow, 1 / 30, config.ball, cast) end for _ = 1, 120 do fast = flight.step(fast, 1 / 120, config.ball, cast) end ok("client and server frame rates agree closely", (slow.position - fast.position).Magnitude < 4)
local p = net.decodeBall(net.encodeBall({ time = 12345678.125, position = v(1.5, 2, -3), velocity = v(4, 5, 6), spin = -0.5 })) ok("a snapshot survives the trip", p.time == 12345678.125 and p.position == v(1.5, 2, -3) and p.velocity == v(4, 5, 6) and p.spin == -0.5) ok("a broken snapshot is refused", net.decodeBall(buffer.create(5)) == nil)
local r = Rules.new(1) ok("ready at first", r:isReady("a", "tackle", 0)) r:setCooldown("a", "tackle", 4, 0) ok("cooling down", not r:isReady("a", "tackle", 3.9)) ok("ready again", r:isReady("a", "tackle", 4)) ok("others are not affected", r:isReady("b", "tackle", 1)) ok("cooldownMult works", Rules.new(0.5):setCooldown("a", "x", 4, 0) == 2)
r:stun("a", 3, 0) r:stun("a", 0.5, 0) ok("a short stun does not shorten a long one", r:isStunned("a", 2.9) and not r:isStunned("a", 3))
ok("no charge without starting", r:endCharge("c", 1, 0.9, 5) == 0) r:startCharge("c", 0) ok("a cheated full charge is cut down", r:endCharge("c", 1, 0.9, 0.05) < 0.2) r:startCharge("c", 0) ok("a real full charge counts", r:endCharge("c", 1, 0.9, 1) == 1) r:startCharge("c", 0) r:stun("c", 1, 0.5) ok("a stun cancels the charge", r:endCharge("c", 1, 0.9, 2) == 0)
r:row("d").dodge = 5 ok("a dribble counters a tackle", r:tackleResult("d", 4.9) == "countered") ok("too late is a steal", r:tackleResult("d", 5) == "steal") r:row("d").safe = 9 ok("a flick is safe", r:tackleResult("d", 6) == "safe")
ok("no flow before 100", not r:startFlow("e", 44, 0)) r:addFlow("e", 250, 0) ok("the bar stops at 100", r:flowBar("e", 44, 0) == 100) ok("flow starts", r:startFlow("e", 44, 0)) ok("not twice", not r:startFlow("e", 44, 1)) r:addFlow("e", 50, 1) ok("the bar runs down", math.abs(r:flowBar("e", 44, 22) - 50) < 0.01) ok("flow ends", not r:inFlow("e", 44)) r:endFlow("e") ok("then it is empty", r:flowBar("e", 44, 45) == 0)
local allowed = 0 for _ = 1, 500 do if r:allow("spam", 0) then allowed += 1 end end ok("spam is stopped", allowed == 30) ok("and forgiven later", r:allow("spam", 1))
local nan = 0 / 0 for name, x in { text = "up", nothing = false, huge = v(1e9, 0, 0), zero = v(), nan = v(nan, 0, 1), inf = v(math.huge, 0, 0), up = v(0, 1, 0) } do ok("bad aim: " .. name, Rules.cleanAim(x, 0.7) == nil) end
local a = Rules.cleanAim(v(0, 50, 50), 0.7) ok("aim is one long and not too steep", math.abs(a.Magnitude - 1) < 1e-6 and a.Y <= 0.7001) ok("aim cannot go into the floor", Rules.cleanAim(v(0, -1, 1), 0.7).Y == 0) ok("bad numbers", Rules.cleanNumber(nan, 0, 1) == nil and Rules.cleanNumber("1", 0, 1) == nil and Rules.cleanNumber(math.huge, 0, 1) == 1)
print(n .. " checks, " .. bad .. " failed") if bad > 0 then error("failed") end
