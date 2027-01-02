import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, ChevronDown, Check, Plus } from 'lucide-react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { FAQ_ITEMS } from '@/data/mockStudyPlans';
import { useAppStore } from '@/store/useAppStore';
import { dashboardPathForRole } from '@/utils/roleNavigation';

function Label({ children }) {
  return <div className="home-label">{children}</div>;
}

function StorySection({ className, children, ...props }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { amount: 0.12 });
  const reduceMotion = useReducedMotion();
  return <motion.section ref={ref} className={className} initial={reduceMotion ? false : { opacity: 0, y: 22 }} animate={reduceMotion || isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }} transition={{ duration: reduceMotion ? 0 : 0.68, ease: [0.22, 1, 0.36, 1] }} {...props}>{children}</motion.section>;
}

export function HomePage() {
  const authUser = useAppStore((state) => state.authUser);
  const startLearningPath = authUser ? dashboardPathForRole(authUser.role) : '/register';
  const [openFaq, setOpenFaq] = useState(FAQ_ITEMS[0]?.id ?? null);
  const [demoStage, setDemoStage] = useState(0);
  const [heroStep, setHeroStep] = useState(0);
  const reduceMotion = useReducedMotion();
  useEffect(() => {
    if (reduceMotion) return undefined;
    const timer = window.setInterval(() => {
      setHeroStep((current) => (current + 1) % 3);
    }, 4600);
    return () => window.clearInterval(timer);
  }, [reduceMotion]);
  const heroLoop = [
    { num: '01', label: 'Capture', title: 'Keep the attempt intact', detail: 'Save the question and your original working together before the context fades.' },
    { num: '02', label: 'Diagnose', title: 'Name the real gap', detail: 'Spot whether it was a missing concept, a rushed step, or a slip under pressure.' },
    { num: '03', label: 'Revisit', title: 'Lock in the recall', detail: 'Return at the right interval so the next similar question feels familiar.' },
  ];
  const stages = [
    { label: 'The attempt', title: 'A correct idea, lost in the last line.', body: 'You applied the chain rule correctly, then substituted x = 2 before simplifying. The arithmetic slipped.' },
    { label: 'The pattern', title: 'This is the fourth time the final step has cost a mark.', body: 'Across recent practice, your method is sound. The consistent gap is checking each substitution before moving on.' },
    { label: 'The next move', title: 'Practise the finish, not the whole chapter.', body: 'A short set of substitution checks is scheduled for today. We will revisit it in three days to see if the pattern has shifted.' },
  ];
  const demo = stages[demoStage];
  return <div className="home-redesign">
    <StorySection className="home-hero">
      <div className="home-wrap hero-wrap">
        <motion.div className="hero-copy" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .8, ease: [.22, 1, .36, 1] }}><Label>A better way to prepare</Label><h1>Your mistakes reveal<br/><em>the path to mastery.</em></h1><p className="hero-lede">Understand your learning patterns, correct your weaknesses, and transform every revision into measurable exam readiness.</p><div className="hero-actions"><Link className="home-button primary" to={startLearningPath}>Start learning <ArrowRight size={16}/></Link><a className="home-button quiet" href="#cycle">Explore the platform <ArrowUpRight size={15}/></a></div><div className="hero-trust"><span className="trust-check"><Check size={13}/></span><span>Built for deliberate practice, calmer revision, and honest progress.</span></div></motion.div>
        <motion.aside className="hero-trace-ledger" aria-label="Example mistake trace" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}>
          <div className="ledger-meta">
            <span>TRACE RECORD</span>
            <span>CALCULUS &middot; CHAIN RULE</span>
          </div>
          <div className="ledger-tabs" role="tablist" aria-label="Trace stages">
            {heroLoop.map((step, index) => (
              <button key={step.num} type="button" role="tab" aria-selected={heroStep === index} className={heroStep === index ? 'active' : ''} onClick={() => setHeroStep(index)}>
                <span>{step.num}</span> {step.label}
              </button>
            ))}
          </div>
          <motion.div key={heroStep} className="ledger-body" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}>
            <h3>{heroLoop[heroStep].title}</h3>
            <p>{heroLoop[heroStep].detail}</p>
          </motion.div>
          <div className="ledger-foot">
            <span>dy/dx = 2(3x + 1) &rarr; <em>check inner factor</em></span>
            <span>{heroStep + 1} / {heroLoop.length}</span>
          </div>
        </motion.aside>
      </div>

    </StorySection>

    <StorySection className="problem-section" id="why"><div className="home-wrap problem-layout"><div className="problem-aside"><Label>The overlooked work</Label><figure className="problem-photo"><img src="https://images.pexels.com/photos/5588404/pexels-photo-5588404.jpeg?auto=compress&cs=tinysrgb&w=1200" alt="Overhead view of a student studying at a desk with notebooks" loading="lazy" decoding="async"/><figcaption>Photo by <a href="https://www.pexels.com/photo/student-studying-on-a-wooden-table-5588404/" target="_blank" rel="noreferrer">Tony Schnagl / Pexels</a></figcaption></figure></div><div className="problem-content"><h2>More practice does not always mean <em>more understanding.</em></h2><div className="problem-copy"><p>A score tells you what happened. It rarely tells you why. Without a way to connect errors across time, students can keep working hard on the same hidden gaps.</p><div className="problem-signals"><div><span>01</span><b>The concept was never secure.</b></div><div><span>02</span><b>The same small slip keeps returning.</b></div><div><span>03</span><b>Revision starts over every time.</b></div></div></div></div></div></StorySection>

    <StorySection className="cycle-section" id="cycle"><div className="home-wrap"><div className="cycle-heading"><Label>A connected learning cycle</Label><h2>Every attempt leaves<br/><em>a useful trace.</em></h2><p>One joined-up record turns practice into a next step that makes sense.</p></div><div className="cycle-rail">{[['01','Capture','Save the question and your first approach.'],['02','Diagnose','Name the reason the answer went off course.'],['03','Connect','Link the mistake to the chapter and its prerequisites.'],['04','Revisit','Return at the right time and check what has changed.']].map(([n,t,d],i)=><article className="cycle-stop" key={n}><span className="cycle-node">{n}</span><div className="cycle-stroke"/><span className="cycle-step">{i === 3 ? 'BUILD RETENTION' : ['KEEP THE CONTEXT','FIND THE CAUSE','SEE THE PATTERN'][i]}</span><h3>{t}</h3><p>{d}</p></article>)}</div></div></StorySection>

    <StorySection className="editorial-section diagnosis-section"><div className="home-wrap editorial-grid"><div className="editorial-copy"><Label>Mistake intelligence</Label><h2>Understand the <em>why</em> behind the wrong answer.</h2><p>Keep the question, your working, and the correction together. A thoughtful diagnosis separates a concept gap from a rushed read or a fragile calculation.</p><ul className="check-list"><li>See the reasoning that led to the answer</li><li>Group recurring causes across your practice</li><li>Correct or refine every diagnosis yourself</li></ul><Link className="text-link" to="/platform/mistake-intelligence">Explore mistake analysis <ArrowRight size={15}/></Link></div><div className="diagnosis-visual"><div className="paper-question"><h3>Find <i>dy / dx</i> when <i>y = (3x + 1)<sup>2</sup></i></h3><div className="working-lines"><span>dy/dx = 2(3x + 1)</span><span className="marked-line">= 6x + 2 <b>×</b></span></div><div className="correction"><span>YOUR METHOD</span><b>Chain rule applied correctly</b><p>Inner derivative was missed in the final multiplication.</p></div></div></div></div></StorySection>

    <StorySection className="revision-section"><div className="home-wrap revision-layout"><div className="revision-copy"><Label>Revision that adapts</Label><h2>Come back to it<br/>before it <em>fades.</em></h2><p>Revision follows what you remember and what you do not. A difficult recall returns sooner; a secure idea earns more space.</p><Link className="text-link" to="/platform/revision-engine">See how revision adapts <ArrowRight size={15}/></Link></div><div className="revision-list"><article><strong>Try it again soon</strong><p>Give a difficult idea another look while the steps are still familiar.</p></article><article><strong>Leave room to forget</strong><p>Return later so recall becomes part of the practice.</p></article><article><strong>Spend less time on what is secure</strong><p>Let stronger topics make room for the areas that need attention.</p></article></div></div></StorySection>

    <StorySection className="mastery-section"><div className="home-wrap unified-progress-layout"><div className="unified-progress-intro"><Label>Foundations &amp; readiness</Label><h2>A clearer picture of where to <em>focus next.</em></h2><p>Chapter practice, recall, and revision history come together in one place — so you can spot fragile foundations early and decide where another focused hour helps most.</p><Link className="text-link" to="/platform/exam-readiness">Explore exam readiness <ArrowRight size={15}/></Link></div><div className="unified-progress-grid"><article><span>01</span><h3>Follow a topic</h3><p>Keep chapters, questions, and related ideas linked in one record.</p></article><article><span>02</span><h3>Notice what needs work</h3><p>Find a gap before it turns into a last-minute surprise.</p></article><article><span>03</span><h3>Return with a purpose</h3><p>Pick up your next session right where recall started to fade.</p></article></div></div></StorySection>

    <StorySection className="dna-section"><div className="home-wrap dna-layout"><div className="dna-copy"><Label>Learning patterns</Label><h2>Understand how you get stuck.</h2><p>Repeated mistakes can come from rushing, second-guessing, or losing a step under pressure. Seeing the pattern makes it easier to practise a response that fits.</p><Link className="text-link" to="/intelligence/mistake-dna">Explore learning patterns <ArrowRight size={15}/></Link></div><div className="pattern-stories"><p><strong>A step gets skipped</strong><span>Slow down at the point where your working often changes.</span></p><p><strong>A concept feels uncertain</strong><span>Reconnect the question to the idea beneath it.</span></p><p><strong>A correct method slips</strong><span>Practise the final check until it becomes familiar.</span></p></div></div></StorySection>

    <StorySection className="twin-section"><div className="home-wrap twin-layout"><div className="twin-heading"><Label>Connected learning</Label><h2>See how one idea leads to another.</h2><p>When a question is difficult, follow the topic back to the foundations that support it.</p><Link className="text-link" to="/intelligence/academic-twin">Explore the learning map <ArrowRight size={15}/></Link></div><div className="topic-path"><p><span>Start with</span><strong>Algebra</strong></p><b aria-hidden="true">&rarr;</b><p><span>Build into</span><strong>Functions</strong></p><b aria-hidden="true">&rarr;</b><p><span>Apply to</span><strong>Chain rule</strong></p></div></div></StorySection>

    <StorySection className="plan-section"><div className="home-wrap plan-layout"><div className="plan-copy"><Label>A plan for the time you have</Label><h2>When the exam is close, know <em>what to do next.</em></h2><p>Balance the time left with chapter value, open gaps, and what you can realistically study. A rescue plan puts the next useful session first.</p><Link className="text-link" to="/app/study-planner">Build a study plan <ArrowRight size={15}/></Link></div><div className="plan-steps"><div><strong>Choose a priority</strong><p>Start with the topic that can close an important gap.</p></div><div><strong>Give it a clear block</strong><p>Set a session length that fits the time you have today.</p></div><div><strong>Return and check</strong><p>Revisit the idea later to see what stayed with you.</p></div></div></div></StorySection>

    <StorySection className="demo-section" id="demo"><div className="home-wrap"><div className="demo-heading"><Label>See the loop in practice</Label><h2>One answer. Three useful <em>questions.</em></h2><p>Step through an example to see how a single mistake can shape the next study move.</p></div><div className="inline-demo"><div className="demo-tabs" role="tablist" aria-label="Example analysis stages">{stages.map((stage,index)=><button key={stage.label} role="tab" aria-selected={demoStage===index} onClick={()=>setDemoStage(index)}><span>0{index+1}</span>{stage.label}</button>)}</div><div className="demo-content" role="tabpanel"><h3>{demo.title}</h3><p>{demo.body}</p><div className="demo-bottom"><span>{demoStage === 0 ? 'A student answer, kept in context' : demoStage === 1 ? 'A pattern across recent practice' : 'A focused plan, adapted to recall'}</span><div><button aria-label="Previous stage" onClick={()=>setDemoStage((demoStage+2)%3)}>←</button><button aria-label="Next stage" onClick={()=>setDemoStage((demoStage+1)%3)}>→</button></div></div></div></div></div></StorySection>

    <StorySection className="outcomes-section"><div className="home-wrap outcomes-layout"><div className="outcomes-title"><Label>What changes</Label><h2>From keeping score<br/>to <em>knowing your next move.</em></h2></div><figure className="outcomes-photo"><img src="https://images.pexels.com/photos/22915923/pexels-photo-22915923.jpeg?auto=compress&cs=tinysrgb&w=1200" alt="Student studying at a desk with a laptop" loading="lazy" decoding="async"/><figcaption>Photo by <a href="https://www.pexels.com/photo/student-22915923/" target="_blank" rel="noreferrer">Votso Sothu / Pexels</a></figcaption></figure><div className="outcome-list"><div><span>Before</span><p>“I got it wrong again.”</p></div><div className="outcome-arrow">↓</div><div><span>With a learning record</span><p>“I know why, and I know what to practise.”</p></div><div className="outcome-foot">Progress becomes visible in your decisions, your recall, and the gaps that stop returning.</div></div></div></StorySection>

    <StorySection className="faq-section"><div className="home-wrap faq-layout"><div className="faq-heading"><Label>Good questions</Label><h2>A few things<br/><em>you may wonder.</em></h2><Link className="text-link" to="/faq">Visit the FAQ <ArrowUpRight size={15}/></Link></div><div className="faq-list">{FAQ_ITEMS.slice(0,5).map((item,index)=><div className="faq-row" key={item.id}><button onClick={()=>setOpenFaq(openFaq===item.id?null:item.id)} aria-expanded={openFaq===item.id}><span className="faq-number">0{index+1}</span><b>{item.q}</b>{openFaq===item.id?<ChevronDown className="faq-chevron open" size={17}/>:<Plus className="faq-chevron" size={17}/>}</button>{openFaq===item.id&&<p>{item.a}</p>}</div>)}</div></div></StorySection>

    <StorySection className="closing-section"><div className="home-wrap closing-layout"><div><Label>Start with one mistake</Label><h2>Make your next<br/><em>study hour count.</em></h2></div><div className="closing-action"><p>Bring your questions, your working, and your curiosity. We’ll help you connect the dots.</p><Link className="home-button primary" to={startLearningPath}>Start learning <ArrowRight size={16}/></Link></div></div></StorySection>
  </div>;
}

