import json,pathlib
T="auth != null && auth.token.email_verified == true && (auth.token.email == 'jorgelanchas22@gmail.com' || auth.token.email == 'jorge.lanchas@triana.salesianos.edu')"
N="root.child('duelosMedievalesV1')"
B=N+".child('bindings').child(auth.uid)"
member=f"auth != null && {B}.child('classid').val() == $cl && {N}.child('accessCodes').child({B}.child('code').val()).child('enabled').val() == true"
sid=B+".child('student').val()"
meta=N+".child('rooms').child($cl).child($room)"
participant=f"({sid} == {meta}.child('p0').val() || {sid} == {meta}.child('p1').val())"
v={'rules':{'duelosHistoria':{'.read':True,'.write':"auth != null && auth.token.email == 'jorge.lanchas@triana.salesianos.edu'"},'duelosMedievalesV1':{'.read':T,'.write':T,
 'profiles':{'$cl':{'.read':member}},
 'private':{'$cl':{'$sid':{'.read':f"{member} && {sid} == $sid"}}},
 'classes':{'$cl':{'.read':member}},
 'accessCodes':{'$code':{'.read':"auth != null"}},
 'bindings':{'$uid':{'.read':"auth != null && auth.uid == $uid",'.write':f"auth != null && auth.uid == $uid && newData.exists() && {N}.child('accessCodes').child(newData.child('code').val()).child('enabled').val() == true && newData.child('classid').val() == {N}.child('accessCodes').child(newData.child('code').val()).child('classid').val() && newData.child('student').val() == {N}.child('accessCodes').child(newData.child('code').val()).child('student').val()",'.validate':"newData.hasChildren(['classid','student','code'])",'classid':{'.validate':"newData.isString()"},'student':{'.validate':"newData.isString()"},'code':{'.validate':"newData.isString() && newData.val().length == 8"},'$other':{'.validate':False}}},
 'rooms':{'$cl':{'.read':member,'$room':{'.write':f"{member} && !data.exists() && newData.exists() && (newData.child('p0').val() == {sid} || newData.child('p1').val() == {sid}) && newData.child('creator').val() == {sid}",'.validate':"newData.hasChildren(['id','classid','p0','p1','name0','name1','creator','blocks','day','created']) && newData.child('blocks').hasChildren()",
 'id':{'.validate':"newData.val() == $room && $room == newData.parent().child('p0').val()+'_'+newData.parent().child('p1').val()"},
 'classid':{'.validate':"newData.val() == $cl"},
 'p0':{'.validate':f"newData.isString() && {N}.child('profiles').child($cl).child(newData.val()).exists() && {N}.child('profiles').child($cl).child(newData.val()).child('available').val() == true && {N}.child('profiles').child($cl).child(newData.val()).child('order').val() < {N}.child('profiles').child($cl).child(newData.parent().child('p1').val()).child('order').val()"},
 'p1':{'.validate':f"newData.isString() && {N}.child('profiles').child($cl).child(newData.val()).exists() && {N}.child('profiles').child($cl).child(newData.val()).child('available').val() == true"},
 'name0':{'.validate':f"newData.val() == {N}.child('profiles').child($cl).child(newData.parent().child('p0').val()).child('name').val()"},
 'name1':{'.validate':f"newData.val() == {N}.child('profiles').child($cl).child(newData.parent().child('p1').val()).child('name').val()"},
 'creator':{'.validate':f"newData.val() == {sid}"},
 'day':{'.validate':"newData.isNumber() && newData.val() >= 1 && newData.val() <= 3"},
 'created':{'.validate':"newData.isNumber() && newData.val() <= now+60000 && newData.val() >= now-300000"},
 'blocks':{'$block':{'.validate':f"($block == '1' || $block == '2' || $block == '3' || $block == '4' || $block == '5' || $block == '6' || $block == '7' || $block == '8' || $block == '9' || $block == '10') && newData.val() == true && {N}.child('profiles').child($cl).child(newData.parent().parent().child('p0').val()).child('approved').child($block).val() == true && {N}.child('profiles').child($cl).child(newData.parent().parent().child('p1').val()).child('approved').child($block).val() == true"}}
 }}},
 'events':{'$cl':{'.read':member,'$room':{'$event':{'.write':f"{member} && {participant} && !data.exists() && newData.exists() && newData.child('actor').val() == {sid}",'.validate':"newData.hasChildren(['actor','type','ts'])",'actor':{'.validate':"newData.isString()"},'type':{'.validate':"newData.isString() && (newData.val() == 'join' || newData.val() == 'start' || newData.val() == 'question' || newData.val() == 'attempt' || newData.val() == 'propose' || newData.val() == 'accept' || newData.val() == 'confirm' || newData.val() == 'dispute')"},'ts':{'.validate':"newData.isNumber() && newData.val() == now"},'payload':{'.validate':"newData.hasChildren()",'first':{'.validate':"newData.isString() && newData.val().length <= 64"},'question':{'.validate':"newData.isString() && newData.val().matches(/^[0-9]{3}$/)"},'outcome':{'.validate':"newData.val() == 'receiver' || newData.val() == 'asker' || newData.val() == 'bothwrong'"},'issue':{'.validate':"newData.isString() && newData.val().length <= 500"},'$other':{'.validate':False}},'$other':{'.validate':False}}}}}
}}}
v['rules']['duelosMedievalesV1']['rooms']['$cl']['$room']['$other']={'.validate':False}
# Teacher operations need their own event types as well; validation remains bounded.
typ=v['rules']['duelosMedievalesV1']['events']['$cl']['$room']['$event']['type']
typ['.validate']='('+T+") || ("+typ['.validate']+")"
v['rules']['duelosMedievalesV1']['events']['$cl']['$room']['$event']['payload']['reason']={'.validate':"newData.isString() && newData.val().length <= 500"}
legacy=json.loads(pathlib.Path('legacy.rules.json').read_text())
legacy['rules']['duelosMedievalesV1']=v['rules']['duelosMedievalesV1']
pathlib.Path('database.rules.json').write_text(json.dumps(legacy,ensure_ascii=False,indent=2))

