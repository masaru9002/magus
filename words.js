// the daily words: one random verb, noun and adjective, picked by the date seed (same three for everyone)
const parseList = (type, csv) =>
  [
    ...new Set(
      csv
        .split(",")
        .map((w) => w.trim())
        .filter(Boolean),
    ),
  ].map((word) => ({ word, type }));
const WORDS = [
  ...parseList(
    "verb",
    "bake,balance,bargain,bend,bounce,bribe,build,burn,carry,carve,catch,chase,climb,collect,cook,count,crack,crawl,cross,dance,deliver,dig,dodge,drag,draw,dress,drift,drop,dry,eat,escape,fetch,fix,float,fold,follow,forge,freeze,gather,grab,guard,guess,hang,haul,hide,hunt,invite,jump,juggle,kick,knit,knock,launch,lift,lock,lose,measure,melt,mend,mix,name,open,order,paint,pack,peel,pick,plant,plug,polish,pour,print,pull,push,race,rattle,reach,read,rescue,ride,ring,roll,row,rub,rush,sail,save,scrub,seal,search,sell,send,shake,share,shave,shout,sink,skate,sketch,slide,smash,sneak,sort,spill,spin,split,squeeze,stack,stamp,steal,steer,stitch,stir,stretch,swap,sweep,swim,swing,switch,tame,taste,tear,tie,tilt,toast,track,trade,trap,trim,trip,twist,unlock,untie,vanish,wake,walk,wash,watch,water,weave,weigh,whistle,wrap,write,borrow,return,repair,tow,pry,smuggle,rehearse,inflate,patch,hitch,deflate,tango,haggle,paddle,stuff,tune",
  ),
  ...parseList(
    "noun",
    "accordion,anchor,apple,balloon,barrel,basket,bell,bench,bicycle,blanket,bottle,bridge,broom,bucket,button,cabinet,candle,canoe,carpet,castle,chair,cheese,chimney,clock,cloud,coin,compass,cookie,crate,crown,curtain,dice,diary,doll,donkey,drawer,drum,duck,elevator,envelope,fence,ferry,fiddle,flag,flute,fountain,fridge,garden,gate,ghost,goat,hammer,hat,helmet,highway,hive,jar,kettle,key,kite,knife,ladder,lamp,lantern,letter,lighthouse,lock,magnet,map,market,mask,mirror,mitten,mountain,mushroom,needle,net,notebook,orchard,painting,parcel,parrot,passport,pebble,piano,pillow,pirate,pocket,pond,postcard,potato,puddle,pump,puzzle,quilt,radio,rake,raft,ribbon,river,roof,rope,saddle,sandwich,scarf,scissors,shell,shovel,shutter,signpost,sofa,spoon,staircase,statue,stool,suitcase,sunflower,teapot,telescope,tent,ticket,toaster,tractor,train,trampoline,trumpet,tunnel,umbrella,vase,violin,wagon,wallet,well,wheel,whistle,window,windmill,ledger,tuba,scarecrow,gramophone,beehive,jukebox,locker,hourglass,stopwatch,megaphone,bagpipe,harness,yacht,trolley,loaf,pumpkin,tin,chandelier,puppet,mailbox,vending machine",
  ),
  ...parseList(
    "adjective",
    "ancient,angry,bashful,bitter,bouncy,brave,breezy,brittle,bubbly,cheap,chilly,clumsy,cozy,crooked,crunchy,curious,damp,dizzy,dusty,eager,elegant,enormous,fancy,faded,fierce,fluffy,foggy,forgotten,frozen,gentle,giant,gloomy,golden,grumpy,hairy,heavy,hollow,honest,hungry,icy,invisible,jealous,jolly,lazy,leaky,lonely,loud,lucky,magnetic,messy,miniature,mysterious,nervous,noisy,odd,old,overdue,patient,picky,polite,proud,quiet,rusty,sacred,secret,shaky,shiny,shy,silent,silly,sleepy,slippery,slow,smelly,sneaky,soggy,sparkly,spicy,squeaky,sticky,stolen,stormy,stubborn,suspicious,swollen,tangled,tiny,tipsy,tough,twisted,unlucky,vain,wobbly,weary,whispering,wild,wooden,worried,wrinkled,missing,borrowed,haunted,runaway,famous,counterfeit,rotten,sunburnt,lopsided,ticklish,glittering,fragile,enchanted,deafening,crumbling,cursed",
  ),
  ...parseList(
    "verb",
    "abandon,abduct,accelerate,accompany,accuse,admire,adopt,advertise,advise,agree,alert,amuse,analyze,announce,apologize,appeal,appear,appoint,approach,approve,arrange,arrest,arrive,ask,assemble,assist,attack,attempt,attend,attract,avoid,await,back,bat,beat,believe,belong,blow,board,boil,book,bow,box,break,breathe,brew,brush,buckle,bury,calculate,call,calm,cancel,care,carpet,cash,celebrate,challenge,change,charge,charm,chat,check,cheer,chew,choose,chop,circle,claim,clap,clean,clear,click,clip,close,coach,compare,compete,complain,complete,confuse,connect,consider,construct,contact,continue,control,convince,copy,correct,cough,cover,crash,create,creep,criticize,crush,cry,cure,curl,cut,cycle,damage,dare,deal,decorate,delay,deny,describe,design,destroy,detect,develop,dial,disappear,discover,discuss,disguise,divide,double,doubt,download,dream,drink,drive,edit,educate,embarrass,employ,empty,encourage,end,enjoy,enter,entertain,examine,exchange,excuse,exercise,expect,explain,explore,face,fail,fall,fasten,fear,feed,fence,file,fill,film,find,finish,fish,fit,flash,flee,flip,flow",
  ),
  ...parseList(
    "noun",
    "airship,almanac,amplifier,anvil,apron,attic,avenue,awning,badge,ballot,banjo,barn,barricade,battery,beacon,beaker,billboard,binoculars,blossom,blueprint,bonnet,bookcase,boomerang,bouquet,bracelet,brooch,bubble,buttonhole,cage,calendar,camcorder,camera,canister,carousel,carriage,carton,cathedral,cellar,cellphone,chain,chalk,chalice,chest,clapper,cliff,clipboard,cloak,compost,conch,concrete,confetti,conservatory,container,corridor,costume,cottage,coupon,crank,dam,deck,detector,doorknob,doormat,downspout,drain,drone,drumstick,duffel,duct,earring,easel,engine,firework,flagpole,flashlight,floorboard,flyer,footbridge,footstool,footprint,freezer,furnace,gallery,garbage,garland,geyser,glacier,glove,gong,gravel,greenhouse,griddle,gutter,handbag,handrail,harbor,hatch,headphones,hearth,hinge,hoop,hot-air balloon,iceberg,icebox,incubator,inkwell,island,jacket,joystick,kiosk,knapsack,labyrinth,lanyard,lawnmower,lectern,license plate,limousine,logbook,luggage,marble,marina,matchbox,medallion,megaphone stand,menagerie,meteor,microscope,milestone,minaret,monocle,mooring,mosque,motorcycle,mural,museum,napkin,necklace,newsstand,observatory,oilcan,overpass,paddleboat,pavilion,pendulum,peppermill,periscope,photograph,picnic,postbox,pram,projector,propeller,pulley,puppet theater,quarry,radar,railway,record",
  ),
  ...parseList(
    "adjective",
    "abandoned,absurd,accurate,adorable,ambitious,ancient-looking,awkward,beautiful,bewildered,blazing,blunt,boiling,brassy,broken,bruised,burning,careful,ceremonial,cheerful,clattering,classic,cloudy,colorful,complicated,confused,cracked,creaky,creeping,criminal,crisp,cruel,dangerous,dazzling,decayed,delicate,delightful,distant,dripping,dramatic,drunken,dull,elastic,embarrassing,empty,exhausted,extraordinary,faulty,fearful,festive,fiery,flashing,flimsy,floral,formal,frantic,friendly,fussy,ghostly,gleaming,graceful,greasy,gritty,gruesome,guarded,hidden,hopeful,humble,impatient,imperfect,impossible,impressive,infectious,jeweled,kind,knotted,knowing,limitless,liquid,dented,majestic,melodic,metallic,muddy,muffled,narrow,natural,neat,obedient,obscure,official,ominous,ordinary,ornate,overgrown,oversized,peaceful,permanent,piercing,playful,pointless,precious,prickly,profitable,proper,protective,public,quivering,rare,reckless,remote,restless,ritual,round,savage,scattered",
  ),
];
function dailyWords(day) {
  const rng = mulberry32(hashStr("words|" + day));
  const pickType = (t) => {
    const list = WORDS.filter((x) => x.type === t);
    return list[Math.floor(rng() * list.length)].word;
  };
  return {
    verb: pickType("verb"),
    noun: pickType("noun"),
    adjective: pickType("adjective"),
  };
}
