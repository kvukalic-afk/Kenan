# Raspodjela 100 naljepnica: HCG 50, ostali po 10 (indeksi kao u gen.prods)
# 0 BPC-157, 1 GHK-Cu, 2 Semaglutide, 3 HCG, 4 Tirzepatide, 5 NAD+
NEED={0:10,1:10,2:10,3:50,4:10,5:10}
# svaki arak: 4 kolone x 13 naljepnica; kolona = jedan proizvod (None = prazno)
SHEETS=[[3,3,3,3],[0,1,2,4],[5,3,None,None]]
ROWS=13
def printed(i): return sum(col==i for s in SHEETS for col in s)*ROWS
