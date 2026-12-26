#include "native.h"
#include "cavern_asset.h"
#define PREVIEW
#define PB_NATIVE
#include "../../studio/src/maze.c"
static u8 saved[PB_SIZE];
static int buttons_last;
void pb_tick(int buttons){
 tick(buttons,buttons&~buttons_last);buttons_last=buttons;
 frames=(frames+1)&65535;render(buttons);
}
void pb_restore(void){
 for(int i=0;i<PB_SIZE;i++)config[i]=saved[i];
 buttons_last=0;begin();pb_tick(0);
}
void pb_boot(void){
 for(int i=0;i<PB_SIZE;i++)saved[i]=cavern_asset[i];
 pb_restore();
}
void pb_save(void){for(int i=0;i<PB_SIZE;i++)saved[i]=config[i];}
void pb_scanline(unsigned y,u16 out[240]){
 if(y>=160)return;
 for(int x=0;x<240;x++){
  u16 c=PAL[(screen[y*120+(x>>1)]>>(8*(x&1)))&255];
  out[x]=((c&31)<<11)|((c&992)<<1)|((c&512)>>4)|(c>>10);
 }
}
int pb_mode(void){return mode;}
int pb_position(void){return location();}
int pb_lives(void){return life;}
int pb_gems(void){return found;}
int pb_won(void){return won;}
int pb_setting(int k){return k<0||k>=3?-1:mode==MAKE?pending[k]:config[slots[k]];}
int pb_selection(void){return item;}
char pb_cell(int k){
 if((unsigned)k>=60)return '?';
 return k==location()?'@':".#SE*!+"[tiles[k]];
}
void pb_export_level(u8 out[318]){
 for(int i=0;i<PB_SIZE;i++)out[i]=config[i];
}
void pb_import_level(const u8 data[318]){
 for(int i=0;i<PB_SIZE;i++)saved[i]=data[i];
 pb_restore();
}
