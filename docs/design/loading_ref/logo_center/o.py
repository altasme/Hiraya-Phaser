P=[(310,310),(500,325),(705,420),(775,340),(810,250),(900,255),(995,265),(1105,410),(1165,430),(1125,500),(1140,535),(1225,575),(1215,610),(1150,668),(1095,708),(980,725),(870,735),(835,800),(850,950),(880,1200),(200,1200),(450,900),(570,620),(540,510),(430,450)]
pts=[(540+x/5,130+y/5) for x,y in P]
for n,k,off,size in [('desktop',1,0,'center/cover'),('phone',844/1920,-(844*9/16-390),'center bottom/cover')]:
    h=open(f'v_c_{n}.html').read()
    bg='data:image/png'+h.split('url(data:image/png')[1].split(')')[0]
    poly=','.join(f'{x*k:.1f}px {y*k+off:.1f}px' for x,y in pts)
    a=f'<div class=a style="inset:0;"><div class=a style="inset:0;background:url({bg}) {size};clip-path:polygon({poly})"></div></div>'
    open(f'v_c_{n}.html','w').write(h.replace('</body>',a+'</body>'))
