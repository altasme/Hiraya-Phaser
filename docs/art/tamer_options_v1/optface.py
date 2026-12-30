import sys; sys.path.insert(0,'/tmp/claude-0/s/831887272466/scratchpad/npc')
import numpy as np
from PIL import Image
from npclib import C, shade
HAIRC=(88,54,40)
def facial(fr,view,style,col=HAIRC):
    if style=='none' or view=='back': return fr
    c=C(fr); o=shade(col,0.5)
    if view=='front':
        if style=='moustache':
            c.poly([(85,66.5),(91,64.5),(95.5,65.8),(100,64.5),(106,66.5),(102,69.8),(95.5,68),(89,69.8)],col,ow=1.0,smooth=True,hi=1.1,lo=0.9)
        if style=='goatee':
            c.poly([(85,66.5),(91,64.5),(95.5,65.8),(100,64.5),(106,66.5),(102,69.8),(95.5,68),(89,69.8)],col,ow=1.0,smooth=True,hi=1.1,lo=0.9)
            c.poly([(90,72),(95.5,71),(101,72),(101,76),(95.5,79.5),(90,76)],col,ow=1.0,smooth=True,hi=1.1,lo=0.85)
        if style=='beard':
            c.poly([(73,60),(78,63),(80,69),(88,71.5),(95.5,72.2),(103,71.5),(111,69),(113,63),(118,60),(119.5,70),(113,78),(95.5,82),(78,78),(72,70)],col,ow=1.1,smooth=True,hi=1.1,lo=0.8)
            c.poly([(86,66.5),(91,64.5),(95.5,65.8),(100,64.5),(105,66.5),(101,69.5),(95.5,68),(90,69.5)],shade(col,1.1),ow=0.9,smooth=True,hi=1.1,lo=0.9)
            c.line([(92,73.5),(95.5,74.8),(99,73.5)],(150,96,80),0.9)
    else:
        if style=='moustache':
            c.poly([(73,69),(80,66.5),(86,69),(82,72.5),(75,72)],col,ow=1.0,smooth=True,hi=1.1,lo=0.9)
        if style=='goatee':
            c.poly([(73,69),(80,66.5),(86,69),(82,72.5),(75,72)],col,ow=1.0,smooth=True,hi=1.1,lo=0.9)
            c.poly([(74,75),(82,74),(86,77),(84,82),(77,82)],col,ow=1.0,smooth=True,hi=1.1,lo=0.85)
        if style=='beard':
            c.poly([(97,62),(100,70),(97,79),(88,85),(78,84),(72,79),(73,72),(80,70),(88,71),(93,67)],col,ow=1.1,smooth=True,hi=1.1,lo=0.8)
            c.poly([(73,69),(80,66.5),(86,69),(82,72.5),(75,72)],shade(col,1.1),ow=0.9,smooth=True,hi=1.1,lo=0.9)
    return c.done()
