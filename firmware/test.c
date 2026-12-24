#include "main/native.h"
#include <assert.h>
#include <stdio.h>

static void press(int key){pb_tick(key);pb_tick(0);}
int main(void){
 pb_boot();assert(pb_mode()==0);
 press(1);assert(pb_position()==0&&pb_lives()==3);
 const int route[]={0,1,2,3,13,23,22,32,42,41,42,43,53,54,55,56,57,58,48,49,39,29,19,9,19,29,39,49,59};
 for(unsigned i=1;i<sizeof(route)/sizeof(*route);i++){
  int step=route[i]-route[i-1];
  pb_tick(step==1?16:step==-1?32:step==10?128:64);
  for(int j=0;j<11;j++)pb_tick(0);
  assert(pb_position()==route[i]);
 }
 assert(pb_gems()==4&&pb_won()&&pb_mode()==3);
 unsigned short pixels[240];int changed=0;
 for(unsigned y=0;y<160;y++){
  pb_scanline(y,pixels);
  for(int x=1;x<240;x++)changed+=pixels[x]!=pixels[x-1];
 }
 assert(changed>1000);
 press(1);press(8);press(1);assert(pb_mode()==4);
 press(16);press(1);assert(pb_lives()==4);
 pb_save();pb_restore();press(1);assert(pb_lives()==4);
 pb_boot();press(1);assert(pb_lives()==3);
 puts("Native game: 28 steps, four crystals, RGB565 rows, RAM save, power-on defaults passed.");
}
