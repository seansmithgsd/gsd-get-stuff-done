--!nonstrict
-- Dad-splanations demo client: builds the rooms from Jobs, runs Core, handles mouse, touch and VR hands.
local RS, Run, UIS, VR, Http, Lighting, Haptic = game:GetService("ReplicatedStorage"), game:GetService("RunService"), game:GetService("UserInputService"), game:GetService("VRService"), game:GetService("HttpService"), game:GetService("Lighting"), game:GetService("HapticService")
local player = game:GetService("Players").LocalPlayer
local Dad = RS:WaitForChild("Dad")
local Core = require(Dad:WaitForChild("Core"))
local DATA = Http:JSONDecode(require(Dad:WaitForChild("Jobs")))
local S = 3.5714 -- studs per metre
local BLUE, GOLD = Color3.fromRGB(59, 157, 255), Color3.fromRGB(255, 194, 59)
local cam = workspace.CurrentCamera
local vr = VR.VREnabled
local fake = nil -- Studio test hand
local rad, v3 = math.rad, function(t) return Vector3.new(t[1], t[2], t[3]) * S end
local function ang(r) return CFrame.Angles(rad(r[1]), rad(r[2]), rad(r[3])) end
local clock = 0
local world, objs, zones, core, job, held, hot, tweens, timers, prog = nil, {}, {}, nil, nil, nil, nil, {}, {}, {}
local function later(d, f) table.insert(timers, { t = clock + d, f = f }) end
local MAT = { wood = Enum.Material.Wood, neon = Enum.Material.Neon, stone = Enum.Material.Concrete }
local function mk(size, color, m)
	local p = Instance.new("Part"); p.Anchored = true; p.CanCollide = false; p.CanQuery = false; p.CanTouch = false; p.CastShadow = false
	p.TopSurface = Enum.SurfaceType.Smooth; p.BottomSurface = Enum.SurfaceType.Smooth; p.Size = size; p.Color = color; p.Material = MAT[m] or Enum.Material.SmoothPlastic
	if m == "glass" then p.Transparency = 0.18 elseif m == "metal" then p.Reflectance = 0.06 end
	return p
end
local function textOn(p, face, t, color, w, h)
	local g = Instance.new("SurfaceGui"); g.Face = face; g.SizingMode = Enum.SurfaceGuiSizingMode.FixedSize; g.CanvasSize = Vector2.new(math.clamp(100 * w / h, 60, 1000), 100); g.LightInfluence = 0; g.Active = false
	local l = Instance.new("TextLabel"); l.Size = UDim2.fromScale(1, 1); l.BackgroundTransparency = 1; l.TextScaled = true; l.Font = Enum.Font.GothamBlack; l.Text = t; l.TextColor3 = color; l.Parent = g; g.Parent = p; return l, g
end
local function build(q)
	local d, off = q.d, CFrame.new(v3(q.p)) * (if q.r then ang(q.r) else CFrame.identity)
	local c = Color3.fromHex(q.c)
	if q.s == "label" then
		local p = mk(Vector3.new(d[1], d[2], 0.004) * S, if q.bg then Color3.fromHex(q.bg) else c, nil); p.Transparency = if q.bg then 0 else 1
		textOn(p, Enum.NormalId.Back, q.t, c, d[1], d[2]); return p, off * CFrame.new(0, 0, -0.001 * S), Vector3.new(d[1], d[2], 0) * S
	elseif q.s == "cyl" then
		local p = mk(Vector3.new(d[2], d[1], d[1]) * S, c, q.m); p.Shape = Enum.PartType.Cylinder; return p, off * CFrame.Angles(0, 0, math.pi / 2), Vector3.new(d[1], d[2], d[1]) * S, off
	elseif q.s == "ball" then
		local p = mk(v3(d), c, q.m); local m = Instance.new("SpecialMesh"); m.MeshType = Enum.MeshType.Sphere; m.Parent = p; return p, off, v3(d)
	end
	return mk(v3(d), c, q.m), off, v3(d)
end
local function worldOf(e) if e.override then return e.override end; return if e.parent then worldOf(e.parent) * e.cf else e.cf end
local function show(e, on) e.vis = on; e.folder.Parent = if on then world else nil end
local function buildJob(j)
	if world then world:Destroy() end
	for _, e in objs do e.folder:Destroy() end
	for _, z in zones do z.part:Destroy() end
	world = Instance.new("Folder"); world.Name = "Room"; world.Parent = workspace; objs, zones, tweens, timers, held, hot = {}, {}, {}, {}, nil, nil
	Lighting.Ambient = Color3.fromRGB(190, 190, 190); Lighting.OutdoorAmbient = Color3.fromRGB(190, 190, 190); Lighting.ClockTime = 14; Lighting.EnvironmentDiffuseScale = 0; Lighting.EnvironmentSpecularScale = 0
	for _, o in j.objects do
		local e = { o = o, id = o.id, parts = {}, rot = o.r or { 0, 0, 0 }, val = 0, folder = Instance.new("Folder") }
		e.cf = CFrame.new(v3(o.p)) * ang(e.rot); e.folder.Name = o.id
		local lo, hi = Vector3.one * 1e6, Vector3.one * -1e6
		for _, q in o.parts do
			local p, off, size, bo = build(q); p.Parent = e.folder; table.insert(e.parts, { p, off })
			bo = bo or off
			for sx = -1, 1, 2 do for sy = -1, 1, 2 do for sz = -1, 1, 2 do local w = bo * (size * Vector3.new(sx, sy, sz) / 2); lo = lo:Min(w); hi = hi:Max(w) end end end
		end
		if o.name then e.center = (lo + hi) / 2; e.box = (hi - lo + Vector3.one * 0.05 * S):Max(Vector3.one * 0.1 * S) end
		objs[o.id] = e
	end
	for _, o in j.objects do if o.parent then objs[o.id].parent = objs[o.parent] end end
	for _, e in objs do show(e, not e.o.hide) end
	for _, z in j.zones do
		local p = mk(Vector3.one * z.rad * 1.5 * S, BLUE, "neon"); p.Shape = Enum.PartType.Ball; p.Transparency = 0.7; p.Name = z.id
		zones[z.id] = { z = z, part = p, cf = CFrame.new(v3(z.p)), parent = z.parent and objs[z.parent], rad = z.rad * S }
	end
end
local function zoneCF(id) return worldOf(zones[id]) end
-- effects
local function one(f)
	local e = objs[f.o]
	if f.show ~= nil then show(e, f.show) end
	if f.p or f.r then
		if held and held.e == e then held = nil end
		e.override = nil; tweens[e] = { t = 0, p0 = e.cf.Position, p1 = if f.p then v3(f.p) else nil, r0 = e.rot, r1 = f.r }
		if f.r then e.rot = f.r end
	end
end
local function doFx(list) for _, f in list or {} do if f.d then later(f.d, function() one(f) end) else one(f) end end end
-- sound and buzz
local function snd(id, vol, speed) local s = Instance.new("Sound"); s.SoundId = id; s.Volume = vol; s.PlaybackSpeed = speed or 1; s.Parent = workspace; s:Play(); game:GetService("Debris"):AddItem(s, 3) end
local function buzz(a, sec)
	if not vr then return end
	for _, m in { Enum.VibrationMotor.LeftHand, Enum.VibrationMotor.RightHand } do pcall(function() Haptic:SetMotor(Enum.UserInputType.Gamepad1, m, a) end); later(sec, function() pcall(function() Haptic:SetMotor(Enum.UserInputType.Gamepad1, m, 0) end) end) end
end
-- text card, drawn on the screen and on the VR board
local ui = { title = "", tag = "", dad = "", extra = "", bar = nil, note = "" }
local noteT = 0
local function note(t, sec) ui.note = t; noteT = clock + (sec or 4.5) end
local function frame(parent, pos, size, color, z) local f = Instance.new("Frame"); f.Position = pos; f.Size = size; f.BackgroundColor3 = color; f.BorderSizePixel = 0; f.ZIndex = z or 1; f.Parent = parent; return f end
local function corner(o, r) local c = Instance.new("UICorner"); c.CornerRadius = UDim.new(r, 0); c.Parent = o end
local function text(parent, y, h, color, font, z) local l = Instance.new("TextLabel"); l.BackgroundTransparency = 1; l.Position = UDim2.fromScale(0.035, y); l.Size = UDim2.fromScale(0.93, h); l.TextScaled = true; l.TextXAlignment = Enum.TextXAlignment.Left; l.TextYAlignment = Enum.TextYAlignment.Center; l.TextWrapped = true; l.Font = font; l.TextColor3 = color; l.ZIndex = z or 2; l.Text = ""; l.Parent = parent; return l end
local function card(parent, pos, size, anchor)
	local f = frame(parent, pos, size, Color3.fromRGB(255, 253, 246)); f.AnchorPoint = anchor; corner(f, 0.06); local st = Instance.new("UIStroke"); st.Color = Color3.fromRGB(31, 58, 95); st.Thickness = 3; st.Parent = f
	local c = { f = f, st = st, tag = text(f, 0.05, 0.12, BLUE, Enum.Font.GothamBold), title = text(f, 0.17, 0.27, Color3.fromRGB(22, 32, 44), Enum.Font.GothamBold), dad = text(f, 0.45, 0.28, Color3.fromRGB(51, 71, 92), Enum.Font.GothamMedium), extra = text(f, 0.74, 0.12, Color3.fromRGB(107, 80, 15), Enum.Font.GothamMedium) }
	c.barw = frame(f, UDim2.fromScale(0.035, 0.86), UDim2.fromScale(0.93, 0.1), Color3.fromRGB(223, 229, 236), 2); corner(c.barw, 0.2); c.bar = frame(c.barw, UDim2.new(), UDim2.fromScale(0, 1), Color3.fromRGB(124, 199, 150), 3); corner(c.bar, 0.2)
	c.bart = text(c.barw, 0.1, 0.8, Color3.fromRGB(22, 32, 44), Enum.Font.GothamBold, 4); return c
end
local gui = Instance.new("ScreenGui"); gui.Name = "DadCard"; gui.ResetOnSpawn = false; gui.IgnoreGuiInset = true; gui.Enabled = not vr; gui.Parent = player:WaitForChild("PlayerGui")
local cards = { card(gui, UDim2.fromScale(0.5, 0.07), UDim2.fromScale(0.5, 0.25), Vector2.new(0.5, 0)) }
local btnRow = frame(gui, UDim2.fromScale(0.5, 0.97), UDim2.fromScale(0.8, 0.1), Color3.new()); btnRow.AnchorPoint = Vector2.new(0.5, 1); btnRow.BackgroundTransparency = 1
local ll = Instance.new("UIListLayout"); ll.FillDirection = Enum.FillDirection.Horizontal; ll.HorizontalAlignment = Enum.HorizontalAlignment.Center; ll.Padding = UDim.new(0.015, 0); ll.SortOrder = Enum.SortOrder.LayoutOrder; ll.Parent = btnRow
local board = mk(Vector3.new(1.2, 0.62, 0.01) * S, Color3.fromRGB(255, 253, 246), nil); board.Name = "Board"
do local g = Instance.new("SurfaceGui"); g.Face = Enum.NormalId.Front; g.SizingMode = Enum.SurfaceGuiSizingMode.FixedSize; g.CanvasSize = Vector2.new(1200, 620); g.LightInfluence = 0; g.Parent = board; table.insert(cards, card(g, UDim2.fromScale(0.5, 0.5), UDim2.fromScale(1, 1), Vector2.new(0.5, 0.5))) end
local function draw()
	for _, c in cards do
		c.tag.Text = ui.tag; c.tag.TextColor3 = if ui.tag == "MUST DO" then Color3.fromRGB(28, 111, 196) else Color3.fromRGB(138, 90, 0); c.title.Text = ui.title
		local n = ui.note ~= ""; c.dad.Text = if n then ui.note else ui.dad; c.dad.TextColor3 = if n then Color3.fromRGB(179, 69, 15) else Color3.fromRGB(51, 71, 92); c.st.Color = if n then Color3.fromRGB(224, 103, 42) else Color3.fromRGB(31, 58, 95)
		c.extra.Text = ui.extra; c.barw.Visible = ui.bar ~= nil
		if ui.bar then c.bar.Size = UDim2.fromScale(math.clamp(ui.bar[1], 0, 1), 1); c.bart.Text = ui.bar[2] end
	end
end
local buttons = {}
local boardCF = CFrame.identity
local function placeBoard()
	board.CFrame = boardCF; board.Parent = if vr then workspace else nil
	for _, b in buttons do b.part.CFrame = boardCF * CFrame.new(-b.x * S, -0.41 * S, -0.02 * S); b.part.Parent = if vr then workspace else nil end
end
local function setButtons(list)
	for _, b in buttons do b.part:Destroy(); b.g:Destroy() end
	buttons = {}; local n = #list; local w = math.min(0.42, 1.6 / math.max(n, 1))
	for i, b in list do
		local color = if b.gold then Color3.fromRGB(138, 95, 0) else Color3.fromRGB(31, 95, 168)
		local g = Instance.new("TextButton"); g.Size = UDim2.fromScale(0.23, 0.8); g.BackgroundColor3 = color; g.TextColor3 = Color3.new(1, 1, 1); g.Text = " " .. b.t .. " "; g.TextScaled = true; g.Font = Enum.Font.GothamBold; g.LayoutOrder = i; g.Name = "B" .. i; g.Parent = btnRow; corner(g, 0.2)
		local lim = Instance.new("UITextSizeConstraint"); lim.MaxTextSize = 30; lim.Parent = g
		g.Activated:Connect(b.f)
		local p = mk(Vector3.new(w - 0.03, 0.13, 0.03) * S, color, nil); textOn(p, Enum.NormalId.Front, b.t, Color3.new(1, 1, 1), w - 0.03, 0.13)
		table.insert(buttons, { part = p, g = g, b = b, x = (i - 1 - (n - 1) / 2) * w })
	end
	placeBoard()
end
-- moving between work spots
local base, look, spotNow, yAdj, fade = CFrame.identity, { yaw = 0, pitch = 0 }, nil, 0, 0
local cc = Instance.new("ColorCorrectionEffect"); cc.Parent = Lighting
local EYE = 1.6
local function headCF() if fake then return CFrame.new() end; return VR:GetUserCFrame(Enum.UserCFrame.Head) end
local function goSpot(s)
	spotNow = s; local dx, dz = s.look[1] - s.p[1], s.look[3] - s.p[3]; look.yaw = math.atan2(-dx, -dz); look.pitch = math.atan2(s.look[2] - EYE, math.sqrt(dx * dx + dz * dz)); fade = 1
	if vr then
		local h = headCF(); local f = h.LookVector; local hy = math.atan2(-f.X, -f.Z); local rot = CFrame.Angles(0, look.yaw - hy, 0)
		base = CFrame.new(Vector3.new(s.p[1], EYE, s.p[3]) * S) * rot * CFrame.new(-h.Position * cam.HeadScale)
	end
	local e = Vector3.new(s.p[1], EYE, s.p[3]) * S; boardCF = CFrame.lookAt(v3(s.panel), e); placeBoard()
end
-- picking
local press, release
local function opens() return if core and not core.over then core:open() else {} end
local function rayBox(o, d, cf, size)
	local lo, ld = cf:PointToObjectSpace(o), cf:VectorToObjectSpace(d); local t0, t1 = 0, 1e6
	for _, a in { "X", "Y", "Z" } do
		local h = size[a] / 2
		if math.abs(ld[a]) < 1e-6 then if math.abs(lo[a]) > h then return nil end
		else local p, q = (-h - lo[a]) / ld[a], (h - lo[a]) / ld[a]; if p > q then p, q = q, p end; t0 = math.max(t0, p); t1 = math.min(t1, q); if t0 > t1 then return nil end end
	end
	return t0
end
local function boxCF(e) return worldOf(e) * CFrame.new(e.center) end
local function hit(o, d)
	local best, bt = nil, 1e6
	if vr then for _, b in buttons do local t = rayBox(o, d, b.part.CFrame, b.part.Size); if t and t < bt then bt, best = t, { btn = b.b } end end end
	if held then
		local id = held.s.a.to; local c, r = zoneCF(id).Position, zones[id].rad * 0.75; local m = c - o; local t = m:Dot(d); if t > 0 and (m - d * t).Magnitude < r and t < bt then best = { zone = id } end
	else for _, s in opens() do local e = s.a.o and objs[s.a.o]; if e and e.vis and e.box then local t = rayBox(o, d, boxCF(e), e.box); if t and t < bt then bt, best = t, { id = s.a.o } end end end end
	return best
end
local function drop() if held then local h = held; held = nil; zones[h.s.a.to].part.Parent = nil; h.e.override = nil end end
local function landed()
	local h = held; held = nil; zones[h.s.a.to].part.Parent = nil; h.e.override = nil
	if h.s.a.k == "place" and not h.s.a.back then local zw = zoneCF(h.s.a.to); local par = if h.e.parent then worldOf(h.e.parent) else CFrame.identity; h.e.cf = CFrame.new(par:PointToObjectSpace(zw.Position)) * h.e.cf.Rotation end
	core:complete(h.s)
end
local function bump(s, v) ui.bar = { v, math.min(100, math.floor(v * 100 + 0.5)) .. "%" }; if v >= 1 then hot = nil; ui.bar = nil; core:complete(s) end end
local function turnBy(s, deg)
	local a, e = s.a, objs[s.a.o]
	if a.k == "turn" then local d = deg * a.dir; if d <= 0 then return end; prog[s] = (prog[s] or 0) + d; e.cf *= CFrame.Angles(0, rad(d * a.dir), 0); bump(s, prog[s] / a.deg)
	else e.val = math.clamp(e.val - deg / 27, 0, a.max); e.cf = CFrame.new(e.cf.Position) * CFrame.Angles(0, 0, -rad(e.val * 27)); ui.bar = { e.val / a.max, string.format("Knob at %.1f", e.val) } end
end
function press(h, hand)
	if not h then return end
	if h.btn then h.btn.f(); return end
	if h.zone then if held and held.s.a.k == "place" then landed() elseif held then held.pouring = true end; return end
	local s; for _, q in opens() do if q.a.o == h.id then s = q; break end end
	if not s then return end
	local k, e = s.a.k, objs[h.id]
	if k == "tap" then core:complete(s)
	elseif k == "place" or k == "pour" then
		local w = worldOf(e); e.override = w; held = { e = e, s = s, hand = hand, t = 0, rel = if hand then hand.cf.Rotation:Inverse() * w.Rotation else w.Rotation }; zones[s.a.to].part.Parent = workspace; snd("rbxasset://sounds/switch.wav", 0.4)
	elseif k == "pump" and not hand then prog[s] = (prog[s] or 0) + 1; snd("rbxasset://sounds/switch.wav", 0.4, 0.9 + prog[s] * 0.08); local c = e.cf; e.cf = c + Vector3.new(0, 0.03, 0); later(0.08, function() if e.cf.Position.Y > c.Position.Y then e.cf = c end end); bump(s, prog[s] / s.a.n)
	else hot = { s = s, hand = hand, last = hand and hand.cf } end
end
function release()
	if held and held.pouring then held.pouring = false end
	if not hot then return end
	local s = hot.s; hot = nil
	if s.a.k == "dial" then
		local v = objs[s.a.o].val
		if math.abs(v - s.a.v) <= s.a.tol then doFx(s.okFx); core:complete(s) elseif v > s.a.v then doFx(s.highFx); note(s.high or ""); core:log("high" .. s.n) else note(s.low or "") end
	end
end
-- job flow
local menu, startJob
local cb = {
	fx = function(l) doFx(l) end, say = function(t) ui.dad = t end, note = function(t) note(t) end,
	spot = function(n) drop(); goSpot(job.spots[n]) end,
	did = function() snd("rbxasset://sounds/electronicpingshort.wav", 0.5); buzz(0.5, 0.06) end,
	miss = function(s) if s.miss then note(s.miss .. ".") end; snd("rbxasset://sounds/electronicpingshort.wav", 0.6, 0.45); buzz(1, 0.25); doFx(s.missFx) end,
	step = function(s, open)
		ui.title = s.t; ui.tag = if s.must then "MUST DO" else "CAN SKIP"; ui.dad = s.say; ui.extra = if #open > 1 then "Or go on to: " .. open[#open].t else ""; ui.bar = nil; prog = {}
		if s.a.k == "choose" then local l = {}; for _, o in s.a.opts do table.insert(l, { t = o.t, f = function() core.picks[s] = o.id; core:complete(s) end }) end; setButtons(l)
		else setButtons(if s.must then {} else { { t = "Skip this step", gold = true, f = function() core:skip() end } }) end
	end,
	finish = function(st, missed, notes)
		drop(); ui.tag = ""; ui.title = string.rep("★", st) .. string.rep("☆", 3 - st) .. "  " .. job.title .. ": done!"; ui.dad = if st == 3 then "That's how it's done. I'd let you do mine." elseif st == 2 then "Solid work. Couple things to clean up." else "Well, it's done. Let's go again."; ui.note = ""
		local l = {}; for _, m in missed do table.insert(l, m.t) end; for _, m in notes do table.insert(l, m) end
		ui.extra = if #l > 0 then "Missed: " .. table.concat(l, "; ", 1, math.min(3, #l)) .. (if #l > 3 then "; and " .. (#l - 3) .. " more" else "") else "Nothing missed."; ui.bar = nil
		setButtons({ { t = "Do it again", f = function() startJob(job) end }, { t = "Pick a job", f = function() menu() end } })
	end,
}
function startJob(j) job = j; buildJob(j); core = Core.new(j, DATA.timeScale, cb); core:start(); note(DATA.maker, 5) end
function menu()
	core = nil; job = DATA.jobs[1]; buildJob(job); goSpot(job.spots.stove); ui.tag = ""; ui.title = "How To Do Stuff: Dad-splanations"; ui.dad = "Pick a job. " .. DATA.maker; ui.note = ""; ui.extra = "Demo build"; ui.bar = nil
	local l = {}; for _, j in DATA.jobs do table.insert(l, { t = j.title, f = function() startJob(j) end }) end; setButtons(l)
end
-- flat screen pointer
local ptr, looking = Vector2.new(), false
local function pray() local r = cam:ViewportPointToRay(ptr.X, ptr.Y); return r.Origin, r.Direction end
local function at(i) return if i.UserInputType == Enum.UserInputType.Touch then Vector2.new(i.Position.X, i.Position.Y) + game:GetService("GuiService"):GetGuiInset() else UIS:GetMouseLocation() end
local function down(p) ptr = p; local h = hit(pray()); if h then press(h, nil) else looking = true end end
local function move(p)
	local d = p - ptr; ptr = p
	if looking then look.yaw += d.X * 0.004; look.pitch = math.clamp(look.pitch + d.Y * 0.004, -1.3, 1.3) elseif hot and not hot.hand and hot.s.a.k == "dial" then turnBy(hot.s, -d.X / cam.ViewportSize.X * 680) end
end
local function up() looking = false; release() end
local T1, TT = Enum.UserInputType.MouseButton1, Enum.UserInputType.Touch
UIS.InputBegan:Connect(function(i, gp) if vr or gp then return end; if i.UserInputType == T1 or i.UserInputType == TT then down(at(i)) elseif i.UserInputType == Enum.UserInputType.MouseButton2 then ptr = at(i); looking = true end end)
UIS.InputChanged:Connect(function(i) if not vr and (i.UserInputType == Enum.UserInputType.MouseMovement or i.UserInputType == TT) then move(at(i)) end end)
UIS.InputEnded:Connect(function(i) if not vr and (i.UserInputType == T1 or i.UserInputType == TT or i.UserInputType == Enum.UserInputType.MouseButton2) then up() end end)
-- VR hands
local hands = {}
for i, side in { "Left", "Right" } do
	local m = Instance.new("Folder"); m.Name = side .. "Glove"; local ps = { { mk(Vector3.new(0.075, 0.03, 0.1) * S, Color3.fromRGB(47, 111, 208)), CFrame.new(0, 0, 0.03 * S) } }
	for f = 0, 3 do table.insert(ps, { mk(Vector3.new(0.015, 0.018, 0.06) * S, Color3.fromRGB(47, 111, 208)), CFrame.new((-0.028 + f * 0.0187) * S, 0, -0.045 * S) }) end
	local beam = mk(Vector3.new(0.02, 0.02, 2.4 * S), Color3.new(1, 1, 1), "neon"); beam.Transparency = 0.55; table.insert(ps, { beam, CFrame.new(0, 0, -1.3 * S) })
	for _, p in ps do p[1].Parent = m end
	hands[i] = { folder = m, parts = ps, cf = CFrame.identity, id = if side == "Left" then Enum.UserCFrame.LeftHand else Enum.UserCFrame.RightHand, down = 0 }
end
local function handHit(H)
	local o = H.cf.Position
	if not held then
		local best, bd = nil, 0.14 * S
		for _, s in opens() do local e = s.a.o and objs[s.a.o]; if e and e.vis and e.box then local p = boxCF(e):PointToObjectSpace(o); local q = p:Max(-e.box / 2):Min(e.box / 2); local d = (p - q).Magnitude; if d < bd then bd = d; best = { id = s.a.o } end end end
		if best then return best end
	end
	return hit(o, H.cf.LookVector)
end
local function grab(H, on)
	if on then H.down += 1; if H.down == 1 and not (held and held.hand == H) then press(handHit(H), H) end
	else
		H.down = math.max(0, H.down - 1); if H.down > 0 then return end
		if held and held.hand == H then local h = handHit(H); if held.s.a.k == "place" and h and h.zone then landed() else drop() end end
		if hot and hot.hand == H then release() end
	end
end
local ctx = Dad:WaitForChild("Controls"); local stick = Vector2.zero
for name, h in { GrabLeft = hands[1], GrabRight = hands[2] } do
	for _, n in { "Trigger", "Grip" } do local a = ctx:WaitForChild(name .. n); a.Pressed:Connect(function() if vr then grab(h, true) end end); a.Released:Connect(function() if vr then grab(h, false) end end) end
end
local adjust, snapped = ctx:WaitForChild("Adjust"), false
local function vrTick(dt)
	stick = adjust:GetState()
	if math.abs(stick.Y) > 0.6 and math.abs(stick.X) < 0.5 then base += Vector3.new(0, -stick.Y * dt * 0.35 * S, 0) end
	if math.abs(stick.X) > 0.7 and not snapped then snapped = true; local p = (base * CFrame.new(headCF().Position * cam.HeadScale)).Position; base = CFrame.new(p) * CFrame.Angles(0, -math.sign(stick.X) * math.pi / 6, 0) * CFrame.new(-p) * base elseif math.abs(stick.X) < 0.3 then snapped = false end
	cam.CFrame = base
	for i, H in hands do
		if fake then H.cf = fake[i] or H.cf else local u = VR:GetUserCFrame(H.id); H.cf = base * (u.Rotation + u.Position * cam.HeadScale) end
		H.folder.Parent = workspace; for _, p in H.parts do p[1].CFrame = H.cf * p[2] end
	end
	if held and held.hand then
		local H, z = held.hand, zones[held.s.a.to]; local p = held.e.override.Position:Lerp(H.cf.Position, math.min(1, dt * 14)); held.e.override = CFrame.new(p) * (H.cf.Rotation * held.rel); local d = (p - zoneCF(held.s.a.to).Position).Magnitude
		if held.s.a.k == "place" then if d < z.rad and held.t > 0.25 then landed() end else held.pouring = d < z.rad + 0.28 * S and held.e.override.UpVector.Y < 0.55 end
	end
	if hot and hot.hand then
		local H = hot.hand; local dcf = hot.last:ToObjectSpace(H.cf); local moved = (H.cf.Position - hot.last.Position).Magnitude; hot.last = H.cf; local s = hot.s
		if s.a.k == "pump" then if moved < 0.3 * S then prog[s] = (prog[s] or 0) + moved / (0.3 * S); bump(s, prog[s] / s.a.n) end
		else local _, _, r = dcf:ToEulerAnglesXYZ(); r = math.deg(r); if math.abs(r) < 60 then turnBy(s, r * (if s.a.k == "dial" then 1.3 else 2.5)) end end
	end
end
-- arrows over what to do next
local marks = {}
for i = 1, 5 do
	local p = mk(Vector3.one * 0.02 * S, BLUE); p.Transparency = 1
	local b = Instance.new("BillboardGui"); b.Size = UDim2.fromScale(0.13 * S, 0.13 * S); b.AlwaysOnTop = true; b.LightInfluence = 0; b.Adornee = p; b.Parent = p
	local l = Instance.new("TextLabel"); l.Size = UDim2.fromScale(1, 1); l.BackgroundTransparency = 1; l.TextScaled = true; l.Font = Enum.Font.GothamBlack; l.Text = "▼"; l.TextColor3 = if i == 1 then BLUE else GOLD; l.Parent = b
	local st = Instance.new("UIStroke"); st.Color = Color3.new(1, 1, 1); st.Thickness = 2; st.Parent = l; marks[i] = p
end
local function aim(dt)
	if not core or core.over or looking then return end
	local s = if held then held.s else core.steps[core.i]; if not s then return end
	local e = s.a.o and objs[s.a.o]; local p = if held then zoneCF(s.a.to).Position elseif e and e.vis and e.box then boxCF(e).Position else nil; if not p then return end
	local v = cam:WorldToViewportPoint(p); local x, y = v.X / cam.ViewportSize.X, v.Y / cam.ViewportSize.Y
	if v.Z > 0 and x > 0.11 and x < 0.89 and y > 0.35 and y < 0.84 then return end
	local d = p - cam.CFrame.Position; local dy = math.atan2(-d.X, -d.Z) - look.yaw; dy = math.atan2(math.sin(dy), math.cos(dy)); local k = math.min(1, dt * 3); look.yaw += dy * k; look.pitch += (math.atan2(d.Y, math.sqrt(d.X * d.X + d.Z * d.Z)) - look.pitch) * k
end
local speed = 1
Run:BindToRenderStep("DadDemo", Enum.RenderPriority.Camera.Value + 1, function(dt)
	dt = math.min(dt, 0.05) * speed; clock += dt
	if cam.CameraType ~= Enum.CameraType.Scriptable then cam.CameraType = Enum.CameraType.Scriptable end
	for i = #timers, 1, -1 do local t = timers[i]; if t.t <= clock then table.remove(timers, i); t.f() end end
	for e, t in tweens do
		t.t = math.min(1, t.t + dt / 0.45); local k = t.t * t.t * (3 - 2 * t.t); local p = if t.p1 then t.p0:Lerp(t.p1, k) else e.cf.Position
		local r = if t.r1 then ang({ t.r0[1] + (t.r1[1] - t.r0[1]) * k, t.r0[2] + (t.r1[2] - t.r0[2]) * k, t.r0[3] + (t.r1[3] - t.r0[3]) * k }) else e.cf.Rotation
		e.cf = CFrame.new(p) * r; if t.t >= 1 then tweens[e] = nil end
	end
	if core then
		core:tick(dt)
		if not core.over then local s = core.steps[core.i]
			if s and s.a.k == "wait" then ui.bar = { (core.waits[s.n] or 0) / s.a.real, s.a.label } elseif core.cook and not hot then local c = core.cook; ui.bar = { c.t / c.a.max, string.format("Kitchen timer %d:%02d", c.t // 60, math.floor(c.t % 60)) } end
		end
	end
	if ui.note ~= "" and clock > noteT then ui.note = "" end
	if vr then vrTick(dt)
	else
		aim(dt); cam.FieldOfView = 72; if spotNow then cam.CFrame = CFrame.new(Vector3.new(spotNow.p[1], EYE, spotNow.p[3]) * S) * CFrame.Angles(0, look.yaw, 0) * CFrame.Angles(look.pitch, 0, 0) end
		if held then
			local o, d = pray(); local dist = (zoneCF(held.s.a.to).Position - cam.CFrame.Position).Magnitude; local c = held.e.override; held.tilt = (held.tilt or 0) + ((if held.pouring then 1.9 else 0) - (held.tilt or 0)) * math.min(1, dt * 6)
			held.e.override = CFrame.new(c.Position:Lerp(o + d * math.max(0.5 * S, dist - 0.12 * S), math.min(1, dt * 14))) * CFrame.Angles(0, 0, held.tilt) * held.rel
		end
		if hot and hot.s.a.k == "turn" then turnBy(hot.s, hot.s.a.dir * dt * 240) end
	end
	if held then
		held.t += dt; local s = held.s
		if s.a.k == "pour" and held.pouring then prog[s] = (prog[s] or 0) + dt; ui.bar = { prog[s] / s.a.sec, "Pouring" }; if prog[s] >= s.a.sec then ui.bar = nil; landed() end end
	end
	local parts, cfs = {}, {}
	for _, e in objs do if e.vis then local w = worldOf(e); if e.lastW ~= w or e.lastV ~= true then e.lastW = w; for _, p in e.parts do table.insert(parts, p[1]); table.insert(cfs, w * p[2]) end end end; e.lastV = e.vis end
	if #parts > 0 then workspace:BulkMoveTo(parts, cfs, Enum.BulkMoveMode.FireCFrameChanged) end
	if held then local z = zones[held.s.a.to]; z.part.CFrame = zoneCF(held.s.a.to); z.part.Transparency = 0.7 - 0.12 * math.sin(clock * 5) end
	local g = 2
	local used = {}
	for _, s in opens() do
		local m = if s.must then marks[1] else marks[g]; if not s.must then g += 1 end
		local e = s.a.o and objs[s.a.o]; local p
		if held and held.s == s then p = zoneCF(s.a.to).Position + Vector3.new(0, 0.16 * S, 0) elseif e and e.vis and e.box then local c = boxCF(e); local h = math.abs(c.RightVector.Y) * e.box.X + math.abs(c.UpVector.Y) * e.box.Y + math.abs(c.LookVector.Y) * e.box.Z; p = c.Position + Vector3.new(0, if c.Y + h / 2 > 1.65 * S then 0 else h / 2 + 0.08 * S, 0) end
		if p and m then m.CFrame = CFrame.new(p + Vector3.new(0, 0.02 * S * math.sin(clock * 5), 0)); used[m] = true end
	end
	for _, m in marks do local w = if used[m] then workspace else nil; if m.Parent ~= w then m.Parent = w end end
	if fade > 0 then fade = math.max(0, fade - dt * 2.2) end; cc.Brightness = -math.min(1, fade * 1.3)
	draw()
end)
local function mode() vr = VR.VREnabled or fake ~= nil; gui.Enabled = not vr; cam.HeadLocked = true; if spotNow then goSpot(spotNow) end; placeBoard() end
VR:GetPropertyChangedSignal("VREnabled"):Connect(mode)
if vr then cam.HeadLocked = true; cam.HeadScale = 1; task.spawn(function() for _ = 1, 40 do if VR:GetUserCFrameEnabled(Enum.UserCFrame.Head) then break end; task.wait(0.25) end; task.wait(0.5); if spotNow then goSpot(spotNow) end end) end
menu()
-- Studio-only test hook
if Run:IsStudio() then
	local b = Instance.new("BindableFunction"); b.Name = "DadTest"; b.Parent = Dad
	b.OnInvoke = function(cmd, a1, a2)
		if cmd == "start" then startJob(DATA.jobs[a1]); return end
		if cmd == "down" then down(a1); return elseif cmd == "move" then move(a1); return elseif cmd == "up" then up(); return end
		if cmd == "speed" then speed = a1; return end
		if cmd == "menu" then menu(); return end
		if cmd == "vr" then fake = if a1 then { CFrame.new(0, -50, 0), CFrame.new(0, -50, 0) } else nil; mode(); return end
		if cmd == "hand" then fake[2] = a1; return end
		if cmd == "grab" then grab(hands[2], a1); return end
		if cmd == "pick" then local s = core.steps[core.i]; for _, x in buttons do if x.b.t == a1 then x.b.f() end end; return end
		if cmd == "wp" then return if a2 then zoneCF(a1) else boxCF(objs[a1]) end
		if cmd == "val" then return objs[a1].val end
		if cmd == "screen" then local v = cam:WorldToViewportPoint((if a2 then zoneCF(a1) else boxCF(objs[a1])).Position); return v end
		if cmd == "state" then if not core then return nil end; if core.over then return { over = true, trace = table.concat(core.trace, " "), stars = core:stars() } end; local s = core.steps[core.i]; return { n = s.n, must = s.must, a = s.a, held = held ~= nil, cook = core.cook and core.cook.t, cookMin = core.cook and core.cook.a.min, trace = table.concat(core.trace, " ") } end
	end
end
