--!nonstrict
-- Step rules shared by both builds. Must match web/core.js in behavior.
local Core = {}
Core.__index = Core
function Core.new(job, scale, cb)
	return setmetatable({ job = job, steps = job.steps, scale = scale, cb = cb, i = 0, ctx = {}, done = {}, missed = {}, notes = {}, cook = nil, waits = {}, spot = nil, over = false, trace = {}, pre = {}, picks = {} }, Core)
end
function Core:log(t) table.insert(self.trace, t) end
function Core:start() self:go(1) end
function Core:applies(s)
	if s.when then for k, list in s.when do if not table.find(list, self.ctx[k]) then return false end end end
	return not (s.needs and not self.done[s.needs])
end
function Core:go(i)
	local S = self.steps
	while i <= #S do
		local s = S[i]
		if not self:applies(s) then i += 1; continue end
		if s.a.k == "cook" then
			self.cook = { t = 0, a = s.a, s = s }; self:log("cook" .. s.n); self.cb.fx(s.fx, s); self.cb.say(s.say); i += 1; continue
		end
		break
	end
	self.i = i
	if i > #S then
		self.over = true; self:log("end" .. self:stars()); self.cb.finish(self:stars(), self.missed, self.notes); return
	end
	if S[i].spot ~= self.spot then self.spot = S[i].spot; self.cb.spot(self.spot) end
	local o = self:open()
	for _, s in o do if s.pre and not self.pre[s] then self.pre[s] = true; self.cb.fx(s.pre, s) end end
	self.cb.step(S[i], o)
end
function Core:open()
	local o, S = {}, self.steps
	if self.over or self.i < 1 then return o end
	for j = self.i, #S do
		local s = S[j]
		if not self:applies(s) then continue end
		if s.a.k == "cook" or s.spot ~= self.spot then break end
		table.insert(o, s)
		if s.must then break end
	end
	return o
end
function Core:miss(s) table.insert(self.missed, s); self:log("miss" .. s.n); self.cb.miss(s) end
function Core:complete(s)
	if self.over or not table.find(self:open(), s) then return false end
	local j = table.find(self.steps, s)
	for q = self.i, j - 1 do local x = self.steps[q]; if self:applies(x) and not x.must then self:miss(x) end end
	if self.cook and s.must then
		local c = self.cook; self.cook = nil
		local r = if c.t < c.a.min then "early" elseif c.t > c.a.max then "late" else "ok"
		self:log(r .. c.s.n)
		if r ~= "ok" then table.insert(self.notes, c.a[r]); self.cb.note(c.a[r]) else self.cb.note("Perfect timing.") end
	end
	if s.a.k == "choose" then self.ctx[s.a.key] = self.picks[s] end
	self.done[s.n] = true; self:log("do" .. s.n)
	self.cb.fx(s.fx, s); self.cb.did(s)
	self:go(j + 1)
	return true
end
function Core:skip()
	local s = self.steps[self.i]
	if self.over or not s or s.must then return false end
	self:miss(s); self:go(self.i + 1); return true
end
function Core:tick(dt)
	if self.over then return end
	if self.cook then self.cook.t += dt * self.scale end
	local s = self.steps[self.i]
	if s and s.a.k == "wait" then
		self.waits[s.n] = (self.waits[s.n] or 0) + dt
		if self.waits[s.n] >= s.a.real then self:complete(s) end
	end
end
function Core:stars() local bad = #self.missed + #self.notes; return if bad == 0 then 3 elseif bad <= 3 then 2 else 1 end
return Core
