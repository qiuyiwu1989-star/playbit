// Up to four bounded event handlers. The same bytecode runs on ARM and WASM.
// Each row stores event, predicate, effect, operand. Zero event ends the list.
enum { ON_START=1, ON_SUCCESS, ON_DAMAGE, ON_SPECIAL };
enum { HEAL=1, BOOST, SPARK };
enum { PROGRAM_BASE=125, PROGRAM_END=141 };
static int turbo, glint, tint;
#ifdef PREVIEW
static int hits[4];
int triggered(int slot){return (unsigned)slot<4?hits[slot]:0;}
#endif
static void dispatch(int event,int progress,int *life){
 for(int i=0;i<4;i++){
  const u8 *row=config+PROGRAM_BASE+4*i;
  if(!row[0])break;
  if(row[0]!=event)continue;
  int check=row[1],action=row[2],n=row[3];
  if(check>10||(check&&check<=5&&*life>check)||(check>5&&progress<check-5))continue;
  if(action==HEAL&&n==1){
   if(*life<config[0])(*life)++;
  }else if(action==BOOST&&n>=1&&n<=5)turbo=60*n;
  else if(action==SPARK&&n>=1&&n<=3){glint=45;tint=n==1?GOLD:n==2?ICE:PINK;}
  else continue;
#ifdef PREVIEW
  hits[i]++;
#endif
 }
}
static void start_blocks(int *life){
 turbo=glint=0;
#ifdef PREVIEW
 for(int i=0;i<4;i++)hits[i]=0;
#endif
 dispatch(ON_START,0,life);
}
static void update_blocks(void){
 if(turbo)turbo--;
 if(glint)glint--;
}
static void draw_blocks(int x,int y){
 if(turbo){
  line(0,158,(turbo*205)>>8,CYAN);
  line(0,159,(turbo*205)>>8,AQUA);
 }
 if(glint){
  int r=29-(glint>>1);
  for(int d=-1;d<=1;d+=2){
   sparkle(x+r*d,y,tint);sparkle(x+d*(r-4),y-r+3,tint);
   sparkle(x+d*(r-4),y+r-3,tint);
  }
 }
}
