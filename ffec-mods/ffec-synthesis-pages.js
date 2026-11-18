// ---- ffec-synthesis-pages (10-30, owner: "where do these visual bugs come from and how do we get rid of them").
// Two Synthesis card bugs:
// 1) The orb. SynthesisCellPresenter.UpdateData always cancels the card's looping "during" orb (or "complete"), and only
//    SynthesisTopScreenPresenter.PlaySynthesisAnimation starts it again. v2's log (10-30 01:39) showed the screen asking
//    while the cards were still Empty (after Claim All), then Synthesize All (History) refilled them through UpdateData
//    with no new ask: name, stars and timer, no orb. Fix (v3, live in 1.6.154): after every UpdateData whose card is
//    Synthesis (2) or Acceptance (3), the card replays its own animation (PlaySynthesisAnimation(true)).
// 2) The "--" cards (owner 11-04: only the first visit to page 2 after Claim All + Synthesize All; leave and come back
//    and the names are there). --craft-max 10 (live since 10-09) puts slots 6-10 on page 2, which Square's 5-slot game
//    never showed. After Claim All the page-2 card models are rebuilt Empty (1); Synthesize All refreshes only the shown
//    page's models, so page 2's keep SynthesisViewType Empty while their SynthesisInfo (the live SynthesisWork store) is
//    running again. First visit: SynthesisCellView.UpdateView draws the Empty layout ("--", "Synthesize"); then UpdateData
//    starts the countdown, whose first tick (<UpdateRemainingTime>b__25_0) sets the model to Synthesis without a redraw -
//    hence the running timer under "--", and the redraw on the next visit (view says Empty, model Synthesis). Seen in v5's
//    log on the owner's PC (11-04 04:25-04:31): page 2's cards held layout 1 after that first visit; a fresh screen drew
//    them right. Fix (v6): on entry to UpdateData, a card whose model says Empty (1) while its slot store says running
//    (IsEmpty false, Materia or Accessory, recipe set) gets the type SynthesisCellModel.Setup would give it - Acceptance (3)
//    if its CalcCompleteDateTime has passed, else Synthesis (2) - and IsComplete to match, before the card draws.
//    Field reads/writes only (v3/v4's call into SynthesisTopContent.UpdateView threw "system error"; v5's page-turn
//    layout reset did not help - the model, not the view, was stale).
// No switch: a bug fix, always loads. Logged as [synthpages] (first lines of each kind only).
(function () {
  var GD = (function () { try { var p = Process.mainModule.path; return p.substring(0, p.lastIndexOf("\\")); } catch (e) { return "."; } })();
  var LG = GD + "\\ffec-gadget.log";
  var logs = 0;
  function slog(s) { if (logs++ > 120) return; try { var f = new File(LG, "a"); f.write(new Date().toISOString().substr(11, 12) + " [synthpages] " + s + "\n"); f.close(); } catch (e) {} }
  var I = globalThis.Il2Cpp;
  if (!I) { slog("NOT installed: no Il2Cpp bridge"); return; }
  var EMPTY = 1, SYNTHESIS = 2, ACCEPTANCE = 3;          // SynthesisViewType
  I.perform(function () {
    try {
      var img = I.domain.assembly("Assembly-CSharp").image;
      var cell = img.class("Command.OutGame.Synthesis.SynthesisCellPresenter");
      var replays = 0, fixes = 0;
      // the value field of a ReactiveProperty<T> object, as a raw address (offset from the object start)
      function rpValue(rp) { return rp.handle.add(rp.field("value").offset); }
      Interceptor.attach(cell.method("UpdateData", 3).virtualAddress, {
        // 2) the stale page-2 model: correct its type before the card draws
        onEnter: function (a) {
          this.c = a[0];
          try {
            if (a[1].isNull()) return;
            var m = new I.Object(a[1]);
            var vt = m.field("<SynthesisViewType>k__BackingField").value;
            if (!vt || vt.isNull()) return;
            var at = rpValue(vt);
            if (at.readS32() !== EMPTY) return;
            var ip = m.field("<SynthesisInfo>k__BackingField").value;
            if (!ip || ip.isNull()) return;
            var infoPtr = ip.handle.add(ip.field("value").offset).readPointer();
            if (infoPtr.isNull()) return;
            var info = new I.Object(infoPtr);
            var fe = info.class.tryField("<IsEmpty>k__BackingField"), fc = info.class.tryField("<CraftType>k__BackingField");
            var fd = info.class.tryField("<CalcCompleteDateTime>k__BackingField"), fr = info.class.tryField("<MateriaRecipeInfo>k__BackingField");
            if (!fe || !fc || !fd) return;                        // not the SynthesisWork store: leave it to the game
            if (info.handle.add(fe.offset).readU8() !== 0) return; // the slot really is empty
            var craft = info.handle.add(fc.offset).readS32();
            if (craft !== 1 && craft !== 2) return;              // CraftType Accessory / Materia
            if (!fr || info.handle.add(fr.offset).readPointer().isNull()) return;   // no recipe: RefreshSynthesisView would throw drawing it
            var done = info.handle.add(fd.offset).readS64().toNumber() < Date.now();
            var t = done ? ACCEPTANCE : SYNTHESIS;
            at.writeS32(t);
            var ic = m.field("<IsComplete>k__BackingField").value;
            if (ic && !ic.isNull()) rpValue(ic).writeU8(done ? 1 : 0);
            if (fixes++ < 30) slog("slot " + m.field("<CraftIndex>k__BackingField").value + ": stale Empty model -> " + (done ? "Acceptance" : "Synthesis") + " before drawing");
          } catch (e) { slog("! before update: " + e); }
        },
        // 1) the orb: replay right after the game's own update cancelled it
        onLeave: function () {
          try {
            if (this.c.isNull()) return;
            var c = new I.Object(this.c), m = c.field("_cellModel").value;
            if (m.isNull()) return;
            var vt = m.field("<SynthesisViewType>k__BackingField").value;
            var t = rpValue(vt).readS32();
            if (t !== SYNTHESIS && t !== ACCEPTANCE) return;
            c.method("PlaySynthesisAnimation", 1).invoke(true);
            if (replays++ < 20) slog("slot " + m.field("<CraftIndex>k__BackingField").value + " type " + t + ": animation replayed after update");
          } catch (e) { slog("! after update: " + e); }
        }
      });
      slog("ready v6: stale Empty models corrected before drawing, animation replayed after update");
    } catch (e) { slog("NOT installed: " + e); }
  });
})();
