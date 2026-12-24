#ifdef PREVIEW
#ifndef PB_NATIVE
static u32 rgba[240*160];
#endif
static int last;
u8 *settings(void){return config;}
int state(void){return mode;}
void begin(void){
 seed=723;record=frames=clock=last=0;mode=INTRO;scene();
#ifdef PB_TILED
 bake_map();
#endif
 buf=screen;
}
#ifndef PB_NATIVE
u32* frame(int keys){
 tick(keys,keys&~last);last=keys;frames=(frames+1)&65535;
 render(keys);
 for(int i=0;i<240*160;i++){
  u16 c=PAL[(screen[i>>1]>>((i&1)*8))&255];
  rgba[i]=0xff000000|((c&31)<<3)|((c&992)<<6)|((c&31744)<<9);
 }
 return rgba;
}
#endif
#else
int main(void){
 for(int i=0;i<PB_SIZE;i++)config[i]=preset.data[i];
 DISP=0x80;seed=723;record=frames=clock=0;mode=INTRO;scene();
#ifdef PB_TILED
 bake_map();
#endif
 int page=0,last=0;
 for(;;){
  int keys=(~KEYS)&0x3ff;
  tick(keys,keys&~last);last=keys;frames=(frames+1)&65535;
  buf=(volatile u16 *)(0x6000000+page*0xa000);
  render(keys);
  while(LINE>=160){}while(LINE<160){}
  DISP=0x404|(page<<4);page^=1;
 }
}

#endif
