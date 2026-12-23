// The seat plans. Change the numbers here to match the real halls: everything else follows.
// Metres. The screen hangs at z=0 and rows climb away from it. Left and right are as the audience sees them.
// Rows, seats and distances are read or ESTIMATED from photos. The screen is 21 x 11.5 m, as published for Cinematica, Tashkent.
const HALLS = {
  // Measured from a straight-on photo: 12 rows of 25 between two stairs, 3 more seats each side in rows 8 to 11, and an unbroken last row.
  // The raised side blocks start level with row 7 (sideFrom), but that row has no side seats: the wall in front hides the screen from them.
  pepsi: { name:'Pepsi IMAX', note:'Grey hall, stairs on both sides', style:'grey', w:23.8, h:14, len:22.5, scrW:21, scrH:11.5, scrY:6.9, firstRow:8.2, depth:1.2, rise:.45, pitch:.62, aisle:1.68, sideFrom:6, sideSeatsFrom:7,
    envBase:'#101216', env:[[0,6,-3,9,2,'#ffffff',4],[-7,2,0,1.5,5,'#e8eeff',2.5],[7,2,0,1.5,5,'#e8eeff',2.5],[0,1,-8,9,4,'#cdd6ff',1.4],[0,5,6,7,1,'#ffffff',4]],
    rows(){ const p=this.pitch, C=12.5*p, A=this.aisle, seat=(n,x)=>({ n, x, pitch:p, type:'chair' });
      return Array.from({length:12},(_,r)=>({ z:this.firstRow+r*this.depth, runs: r===11 ? [seat(37,-18.5*p)] : r>=this.sideSeatsFrom ? [seat(3,-C-A-3*p),seat(25,-C),seat(3,C+A)] : [seat(25,-C)] })); } },
  blue: { name:'Blue IMAX', note:'Blue hall with front loungers', style:'blue', w:24.4, h:13.4, scrW:21, scrH:11.5, scrY:6.75, firstRow:8.6, afterLoungers:1.75, depth:1.25, rise:.42, pitch:.75, aisle:1.3, loungePitch:1.07,
    envBase:'#070a1c', env:[[0,6,-3,9,2,'#4f8dff',6],[-7,2,0,1.5,5,'#2f55ff',5],[7,2,0,1.5,5,'#2f55ff',5],[0,1,-8,9,4,'#cdd6ff',1.6],[0,5,6,5,1,'#fff1e0',4]],
    rows(){ const p=this.pitch, C=7*p, right=[5,5,5,6,6,6,6,6,6,6,6,6,6];
      return right.map((n,r)=>({ z:this.firstRow+(r?this.afterLoungers+(r-1)*this.depth:0), runs:[
        { n:6, x:-C-this.aisle-6*p, pitch:p, type:'chair' },
        r ? { n:14, x:-C, pitch:p, type:'chair', skip:r===12?[4,9]:[] } : { n:11, x:-5.5*this.loungePitch, pitch:this.loungePitch, type:'lounger' },
        { n, x:C+this.aisle, pitch:p, type:'chair' } ] })); } },
};
for (const h of Object.values(HALLS)) {
  h.plan = h.rows(); h.len = h.len || h.plan[h.plan.length-1].z + 3.5; h.seats = [];
  h.plan.forEach((row,r)=>{ let s=0; for(const q of row.runs){ const has=k=>k>=0&&k<q.n&&!(q.skip||[]).includes(k);
    for(let k=0;k<q.n;k++)if(has(k))h.seats.push({ i:h.seats.length, r, s:s++, x:q.x+(k+.5)*q.pitch, y:r*h.rise, z:row.z, type:q.type, first:!has(k-1), last:!has(k+1), eye:q.type==='lounger'?1.06:1.2 }); } });
}
let HALL, SEATS; // the hall on show
function useHall(id){ HALL=HALLS[id]; SEATS=HALL.seats; }
