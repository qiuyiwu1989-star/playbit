// MAKE edits a pending copy. Applying starts a new run. A ROM is never modified.
#ifndef PB_EDIT
#define PB_EDIT {0,4,124}
#define PB_LIMITS {{1,5,1,3},{60,160,5,100},{2,5,1,5}}
#define PB_LABELS {t_life,t_fall,t_chain}
#endif
static const u8 slots[3]=PB_EDIT,limits[3][4]=PB_LIMITS;
static const u8 *const menu_names[3]=PB_LABELS;
static int item, pending[3];
static void begin_edit(void){
 item=0;for(int i=0;i<3;i++)pending[i]=config[slots[i]];mode=MAKE;
}
static void edit(int pressed){
 if(pressed&B){mode=PAUSE;return;}
 if(pressed&A){
  for(int i=0;i<3;i++)config[slots[i]]=pending[i];
  record=0;reset();return;
 }
 if(pressed&START){for(int i=0;i<3;i++)pending[i]=limits[i][3];return;}
 if(pressed&UP)item=item?item-1:2;
 if(pressed&DOWN)item=item==2?0:item+1;
 int lo=limits[item][0],hi=limits[item][1],step=limits[item][2];
 int next=pending[item]+step*(!!(pressed&RIGHT)-!!(pressed&LEFT));
 pending[item]=next<lo?lo:next>hi?hi:next;
}
static void make_panel(void){
 box(17,3,206,154,BLUE);box(19,5,202,150,INK);
 label(t_make,120,9,GOLD);label(t_how,120,28,ICE);
 for(int i=0;i<3;i++){
  int y=44+20*i, c=i==item?GOLD:WHITE;
  box(31,y,178,18,i==item?BLUE:SHADOW);
  if(i==item)box(31,y,3,18,GOLD);
  label(menu_names[i],83,y+3,c);
  int n=pending[i]>=100?3:pending[i]>=10?2:1;
  number(166-n*4,y+4,pending[i],n,c);
  if(i==item)for(int d=-1;d<=1;d+=2)for(int j=-3;j<=3;j++)dot(166+d*(24-abs1(j)),y+9+j,GOLD);
 }
 label(t_apply,120,108,WHITE);label(t_default,120,125,ICE);
#ifndef PREVIEW
 label(t_session,120,140,CREAM);
#endif
}
