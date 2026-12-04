# Peptid Centar B13 · „Porodična grupa, epizoda 2: 02:13 ujutro“ · tihi (bez glasa), titlovi nose priču
# Serija „Tijelo kao porodica“ (STRATEGIJA_V2). Edukativna linija, bez proizvoda u kadru.
# Činjenice: Spiegel i sar., Ann Intern Med 2004 (PMID 15583226): 12 zdravih muškaraca, 2 dana sna od 4 h:
#   leptin −18 %, grelin +28 %, glad +24 %. Hormon rasta (peptid, 191 aminokiselina) najveći talas luči u prvom dubokom snu
#   (udžbenička endokrinologija). Leptin: peptid od 167 aminokiselina. Kortizol je steroid, nije peptid.
SCRIPT = [
    dict(sub="02:13. Ti scrollaš. A tvoje tijelo je upravo otvorilo grupu.", acc=["02:13."], scene="hook", dur=3.6),
    dict(sub="Kortizol: „Ustaj, sutra je rok!“", acc=["Kortizol:"], scene="kortizol", dur=2.8),
    dict(sub="Hormon rasta čeka duboki san da krene s popravkom.", acc=["Hormon", "rasta"], scene="gh", dur=3.4),
    dict(sub="Ali dubokog sna nema. Ti gledaš još jedan video.", acc=["nema."], scene="scroll", dur=3.2),
    dict(sub="Leptin, hormon sitosti: „Ja se gasim. Sutra nema sitosti.“", acc=["Leptin,"], scene="leptin", dur=3.6),
    dict(sub="Grelin, hormon gladi: „A ja sutra dolazim jači.“", acc=["Grelin,"], scene="grelin", dur=3.4),
    dict(sub="Nije šala: dvije noći po 4 sata sna, leptin −18 %, grelin +28 %, glad +24 %.", acc=["−18", "+28", "+24"], scene="study", dur=5.0),
    dict(sub="I onda u 7:00, nana: „Jesi li jeo?“", acc=["nana:"], scene="nana", dur=3.2),
    dict(sub="Hormon rasta, leptin i grelin su peptidi. Kortizol nije. On je steroid.", acc=["peptidi.", "steroid."], scene="all", dur=4.4),
    dict(sub="Pošalji onome ko je sad budan. I napiši SAN ako hoćeš epizodu 3.", acc=["SAN"], scene="cta", dur=4.2),
]
