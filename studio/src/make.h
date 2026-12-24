// MAKE edits a pending copy. Applying starts a new run. A ROM is never modified.
static int item, pending[3];
static void begin_edit(void){
 item=0;pending[0]=config[0];pending[1]=config[4];pending[2]=config[124];mode=MAKE;
}
static void edit(int pressed){
 if(pressed&B){mode=PAUSE;return;}
 if(pressed&A){
  config[0]=pending[0];config[4]=pending[1];config[124]=pending[2];
  record=0;reset();return;
 }
 if(pressed&START){pending[0]=3;pending[1]=100;pending[2]=5;return;}
 if(pressed&UP)item=item?item-1:2;
 if(pressed&DOWN)item=item==2?0:item+1;
 int step=item==1?5:1,lo=item==0?1:item==1?60:2,hi=item==1?160:5;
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
  label(i==0?t_life:i==1?t_fall:t_chain,83,y+3,c);
  int n=pending[i]>=100?3:pending[i]>=10?2:1;
  number(166-n*4,y+4,pending[i],n,c);
  if(i==item)for(int d=-1;d<=1;d+=2)for(int j=-3;j<=3;j++)dot(166+d*(24-abs1(j)),y+9+j,GOLD);
 }
 label(t_apply,120,108,WHITE);label(t_default,120,125,ICE);
#ifndef PREVIEW
 label(t_session,120,140,CREAM);
#endif
}
