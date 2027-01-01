// Loaded inside Studio's signed-in React client. Keep private desk data on the server.
function DeskDialog({label, title, children, disabled=false, primary=false}) {
  const h=b.createElement, ref=b.useRef(null)
  function close(){ ref.current.close() }
  return h(b.Fragment,null,
    h('button',{type:'button',className:primary?'primary':'deskToggle',disabled,onClick:()=>ref.current.showModal()},label),
    h('dialog',{ref,className:'researchDesk','aria-label':title,onClick:e=>e.stopPropagation()},
      h('div',{className:'deskHeading'},h('strong',null,title),
        h('button',{type:'button',onClick:close},'Close')),
      children(close)))
}
function deskLink(label,href) {
  if (!href || !href.startsWith('https://')) return null
  return b.createElement('a',{key:href,href,target:'_blank',rel:'noopener noreferrer'},label+' ↗')
}
function ResearchDesk({items,memory,open,add}) {
  const h=b.createElement, d=memory?.desks || {}, [error,setError]=b.useState(''), [saving,setSaving]=b.useState(false)
  const papers=items.filter(p=>p.format==='Research'&&!['Published','Archived'].includes(p.status))
    .sort((a,z)=>Number(!!a.siteApproval)-Number(!!z.siteApproval)||z.created.localeCompare(a.created))
  return h(DeskDialog,{label:'Research & sponsors',title:'Research & sponsors'},close=>
    h('div',{className:'deskBody'},
      h('strong',null,'Daniel’s workspace'),
      d.research?h('div',{className:'deskLinks'},
        deskLink('Research & Ventures',d.research+'#research'),deskLink('Interviews',d.research+'#episodes'),
        deskLink('Saved',d.research+'#saved'),deskLink('Sponsorships',d.sponsor)):
        h('small',null,'Refresh to load connected desks.'),
      h('small',null,'External desks use their own sign-in. Sponsorships currently requires the owner.'),
      h('details',null,h('summary',null,'+ Add a research draft'),
        h('form',{onSubmit:async e=>{
          e.preventDefault()
          const form=e.currentTarget, fields=Object.fromEntries(new FormData(form))
          setError('');setSaving(true)
          try {
            const item=await add({id:'research-'+crypto.randomUUID(),action:'create',format:'Research',...fields})
            form.reset();close();open(item)
          }catch(err){setError(err.message)}finally{setSaving(false)}
        }},
        h('label',null,'Headline',h('input',{name:'title',maxLength:160,required:true})),
        h('label',null,'Source link',h('input',{name:'source',required:true,type:'url',pattern:'https://.+',placeholder:'https://…'})),
        h('label',null,'Draft',h('textarea',{name:'body',rows:6,maxLength:8000,required:true})),
        h('button',{className:'primary',disabled:saving},saving?'Saving…':'Save private draft'),
        error&&h('small',{role:'alert'},error))),
      h('strong',null,'Research · '+papers.length),
      papers.map(p=>h('button',{key:p.id,className:'deskPaper',onClick:()=>{close();open(p)}},
        h('small',null,[d.sources?.[p.source]?'Daniel’s brief':p.by,p.siteApproval?'Site approved by '+p.siteApproval.by:p.status,'v'+p.version].join(' · ')),
        p.title)),
      h('small',null,'Website decisions apply to one version. Social posts have their own queue.')))
}
function ResearchDecision({item:p,memory,busy,commit}){
  const h=b.createElement, refs=memory?.desks?.sources?.[p.source]||[], ok=p.siteApproval
  const draft=['Idea','Changes'].includes(p.status)
  if (!['Idea','Changes','Review','Approved'].includes(p.status))return null
  const missing=!p.media && (p.source?.includes('/answers/earnings/')||/^idea-research-[a-f0-9]{40}/.test(p.id))
  const disabled=busy||!!p.block||!!p.rewrite||!!p.session?.pending
  const label=ok?'Site approved · '+ok.by:draft?'Edit research draft':'Review for website'
  return h('div',{className:'deskBar'},h(DeskDialog,{label,title:'Website review · v'+p.version,disabled},close=>
    h('div',{className:'deskBody'},
      h('strong',null,p.title),
      refs.length>0&&h('small',null,'Daniel Druger · Research & Ventures'),
      h('div',{className:'deskLinks'},deskLink('Open source',p.source),refs.map(r=>deskLink(r.label,r.href))),
      p.media&&h(ue,{src:p.media,alt:p.title}),
      h('div',{style:{whiteSpace:'pre-wrap'}},p.body),
      h('small',null,ok?'Approved by '+ok.by+'. Withdrawing stops pending publication only.':
        'Approval authorizes publication on theadsn.com after source checks. A change requires a new review. Social distribution is separate.'),
      !ok&&h('details',null,h('summary',null,'Edit headline, source and text'),
        h('form',{onSubmit:e=>{
          e.preventDefault()
          const fields=Object.fromEntries(new FormData(e.currentTarget))
          close();commit('revise',{...fields,keep:true,format:'Research',captions:p.captions})
        }}, h('label',null,'Headline',h('input',{name:'title',required:true,defaultValue:p.title,maxLength:160})),
        h('label',null,'Source',h('input',{name:'source',type:'url',required:true,defaultValue:p.source,pattern:'https://.+'})),
        h('label',null,'Draft',h('textarea',{name:'body',required:true,rows:10,maxLength:8000,defaultValue:p.body})),
        h('small',null,'Artwork and social captions stay unchanged. Check both before approving.'),
        h('button',{disabled,className:'primary'},'Save for review'))),
      missing&&h('small',null,'Attach the finished graphic before website approval.'),
      !draft&&h('button',{disabled:disabled||(!ok&&(missing||!p.source||!p.body)),className:'primary',onClick:()=>{
        if(!window.confirm((ok?'Withdraw website approval for':'Approve website publication of')+' v'+p.version+' — '+p.title+'?'))return
        close();commit(ok?'researchRevoke':'researchApprove',{confirm:true})
      }},ok?'Withdraw website approval':'Approve v'+p.version+' for website'))))
}
