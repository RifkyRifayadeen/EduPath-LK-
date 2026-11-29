// Hand-picked study resources from reliable sources. Every link was opened and checked when added,
// and services/linkCheck.js checks it again before a student sees it.
// concepts = the quiz concepts it helps with (same names as in the question generators and bank).
// expect = words the page title must contain, so a "page not found" screen is never shown.

const ALL = '*';

// Videos: minutes are the real video lengths from YouTube.
const video = (id, title, provider, level, minutes, concepts, description) => ({
  id: `yt-${id}`, type: 'video', url: `https://www.youtube.com/watch?v=${id}`,
  thumbnail: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`, title, provider, level, minutes, concepts, description,
});

const page = (id, type, url, title, provider, level, minutes, concepts, description, expect) => ({
  id, type, url, title, provider, level, minutes, concepts, description, expect,
});

const mif = (id, path, level, minutes, concepts, title, description, expect = title) =>
  page(id, 'article', `https://www.mathsisfun.com/${path}`, title, 'Math is Fun', level, minutes, concepts, description, expect);
const phet = (slug, level, concepts, title, description) =>
  page(`phet-${slug}`, 'interactive', `https://phet.colorado.edu/en/simulations/${slug}`, title, 'PhET, University of Colorado', level, 15, concepts, description, 'PhET');
const physics = (id, path, level, minutes, concepts, title, description, expect) =>
  page(id, 'article', `https://www.physicsclassroom.com/${path}`, title, 'The Physics Classroom', level, minutes, concepts, description, expect);
const wiki = (id, article, level, minutes, concepts, title, description, expect) =>
  page(id, 'article', `https://en.wikipedia.org/wiki/${article}`, title, 'Wikipedia', level, minutes, concepts, description, expect || title);
const wikiPdf = (id, article, level, concepts, title, description) =>
  page(id, 'pdf', `https://en.wikipedia.org/api/rest_v1/page/pdf/${article}`, title, 'Wikipedia (PDF copy)', level, 25, concepts, description);
const unesco = (number, concepts, title, description, expect) =>
  page(`unesco-${number}`, 'article', `https://whc.unesco.org/en/list/${number}/`, title, 'UNESCO World Heritage Centre', 'intermediate', 8, concepts, description, expect);

const catalog = {
  'Linear Equations': [
    video('LDIiYKYvvdA', 'Solving 2-Step Equations', 'Math Antics', 'beginner', 10, ['Expanding brackets'], 'A gentle start: undo operations step by step to find x.'),
    video('eZsyV0ISzV8', 'Equations with Variables on Both Sides', 'Math with Mr. J', 'intermediate', 9, ['Unknown on both sides'], 'How to collect the x terms on one side.'),
    video('7DPWeBszNSM', 'How to Solve Linear Equations', 'The Organic Chemistry Tutor', 'advanced', 20, ['Equations with fractions', 'Expanding brackets'], 'Many worked examples, including brackets and fractions.'),
    mif('mif-linear', 'algebra/linear-equations.html', 'beginner', 8, [], 'Linear Equations', 'What a linear equation is, with simple examples.'),
    mif('mif-solving', 'algebra/equations-solving.html', 'intermediate', 10, ['Unknown on both sides', 'Equations with fractions'], 'Solving Equations', 'Methods for solving equations, with practice.'),
    mif('mif-word', 'algebra/word-questions-solving.html', 'advanced', 12, ['Consecutive number problems', 'Age word problems'], 'Solving Word Questions', 'How to turn a word problem into an equation.'),
    phet('graphing-lines', 'intermediate', [], 'Graphing Lines (simulation)', 'Change an equation and watch its line move.'),
  ],
  'Quadratic Equations': [
    video('3kE_Q-JdlO4', 'Factorising Quadratics, Part 1', 'Cognito', 'beginner', 6, ['Factorising trinomials'], 'Factorising when the x² coefficient is 1.'),
    video('wJ_tLEwEEi8', 'Solving Quadratics by Factorisation', 'Corbettmaths', 'intermediate', 7, ['Solving by factorisation', 'Forming a quadratic (area)', 'Forming a quadratic (numbers)'], 'Factorise, then use each bracket to find x.'),
    video('nfLb8MPO99U', 'Factorising Quadratics, Part 2', 'Cognito', 'advanced', 8, ['Quadratics with a leading coefficient'], 'Factorising when the x² coefficient is more than 1.'),
    mif('mif-factoring', 'algebra/factoring-quadratics.html', 'beginner', 10, ['Factorising trinomials', 'Solving by factorisation'], 'Factoring Quadratics', 'Step-by-step factorising with examples.'),
    mif('mif-quadratic', 'algebra/quadratic-equation.html', 'intermediate', 10, ['Solving by factorisation'], 'Quadratic Equations', 'What quadratic equations are and how to solve them.'),
    phet('area-model-algebra', 'beginner', ['Factorising trinomials'], 'Area Model Algebra (simulation)', 'See factors as the sides of a rectangle.'),
    phet('graphing-quadratics', 'advanced', [], 'Graphing Quadratics (simulation)', 'Explore how the numbers change the curve.'),
  ],
  'Simultaneous Equations': [
    video('UDRTu2cInFU', 'Simultaneous Equations by Elimination', 'FuseSchool', 'beginner', 6, ['Adding and subtracting equations', 'Elimination'], 'The elimination idea, explained simply.'),
    video('68hMhae269k', 'Elimination Technique', 'Cognito', 'intermediate', 8, ['Elimination', 'Elimination with multiplying'], 'Worked elimination, including multiplying first.'),
    video('HL2fDIOMLJ0', 'Elimination Using Addition and Multiplication', 'The Organic Chemistry Tutor', 'advanced', 10, ['Elimination with multiplying'], 'Harder elimination examples.'),
    mif('mif-systems', 'algebra/systems-linear-equations.html', 'beginner', 15, ['Elimination', 'Adding and subtracting equations'], 'Systems of Linear Equations', 'Graph, substitution and elimination methods.'),
    mif('mif-word-sim', 'algebra/word-questions-solving.html', 'advanced', 12, ['Ticket word problems', 'Coin word problems'], 'Solving Word Questions', 'How to turn a word problem into equations.'),
    phet('equality-explorer-two-variables', 'intermediate', [], 'Equality Explorer: Two Variables (simulation)', 'Balance two unknowns on a scale.'),
  ],
  Triangles: [
    video('LAlQnW6-6c4', 'Finding a Missing Angle of a Triangle', 'Math with Mr. J', 'beginner', 5, ['Angle sum of a triangle', 'Isosceles triangles', 'Angles in a ratio'], 'Use the 180° rule to find an angle.'),
    video('WqhlG3Vakw8', 'The Pythagorean Theorem', 'Math Antics', 'intermediate', 13, ["Pythagoras: the hypotenuse", "Pythagoras: finding a shorter side"], 'What Pythagoras’ theorem means and how to use it.'),
    video('ndqxxAUDF5Y', 'Exterior Angle Theorem', 'The Organic Chemistry Tutor', 'advanced', 13, ['Exterior angle of a triangle'], 'Exterior angle rule with practice problems.'),
    mif('mif-180', 'proof180deg.html', 'beginner', 5, ['Angle sum of a triangle'], 'Triangles Contain 180 Degrees', 'Why the angles of a triangle add to 180°.', '180 Degrees'),
    mif('mif-triangle', 'triangle.html', 'beginner', 8, ['Isosceles triangles'], 'Triangles: Types', 'Equilateral, isosceles and scalene triangles.', 'Triangles'),
    mif('mif-pythagoras', 'pythagoras.html', 'intermediate', 10, ["Pythagoras: the hypotenuse", "Pythagoras: finding a shorter side"], 'Pythagorean Theorem', 'The theorem with a worked proof and examples.'),
  ],
  Circles: [
    video('y7-yT5qUtN0', 'Angles at the Centre and Circumference', 'Corbettmaths', 'intermediate', 5, ['Angle at the centre', 'Angle in a semicircle'], 'Why the angle at the centre is double.'),
    video('nd46bA9DKE0', 'Circles: Angles, Arcs and Chords', 'The Organic Chemistry Tutor', 'advanced', 33, ['Angle at the centre', 'Cyclic quadrilaterals', 'Sectors of a circle'], 'A long lesson covering many circle angle rules.'),
    mif('mif-circle', 'geometry/circle.html', 'beginner', 8, ['Circumference'], 'Circle', 'Radius, diameter and circumference.'),
    mif('mif-circle-area', 'geometry/circle-area.html', 'beginner', 8, ['Area of a circle', 'Area between two circles'], 'Area of a Circle', 'How to find the area of a circle.'),
    mif('mif-sector', 'geometry/circle-sector-segment.html', 'intermediate', 8, ['Sectors of a circle'], 'Circle Sector and Segment', 'Area and arc length of a sector.'),
    mif('mif-theorems', 'geometry/circle-theorems.html', 'advanced', 12, ['Angle at the centre', 'Angle in a semicircle', 'Cyclic quadrilaterals'], 'Circle Theorems', 'The main angle theorems, with diagrams.'),
  ],
  'Area & Volume': [
    video('qJwecTgce6c', 'Volume', 'Math Antics', 'beginner', 13, ['Volume of a cuboid', 'Capacity in litres'], 'What volume is and how to measure it.'),
    video('_QdIzOVcjNI', 'Volume of Cylinders and Prisms', 'Cognito', 'intermediate', 3, ['Volume of a cylinder', 'Finding a height from a volume'], 'A quick method for cylinder volume.'),
    video('aEpkAtf2L54', 'Volume and Surface Area of a Cylinder', 'The Organic Chemistry Tutor', 'advanced', 11, ['Volume of a cylinder', 'Total surface area'], 'Worked volume and surface area questions.'),
    mif('mif-area', 'area.html', 'beginner', 8, ['Area of a triangle', 'Area of a trapezium'], 'Area of Plane Shapes', 'Area formulas for common shapes.'),
    mif('mif-trapezium', 'geometry/trapezoid.html', 'intermediate', 6, ['Area of a trapezium'], 'Trapezium (Trapezoid)', 'The trapezium area formula.', 'Trapez'),
    mif('mif-cuboid', 'geometry/cuboids-rectangular-prisms.html', 'intermediate', 8, ['Volume of a cuboid', 'Total surface area', 'Finding a height from a volume'], 'Cuboids and Rectangular Prisms', 'Volume and surface area of cuboids.', 'Cuboids'),
    mif('mif-volume', 'geometry/volume.html', 'beginner', 6, ['Capacity in litres'], 'Volume', 'Volume units, including litres.'),
  ],
  'Force & Motion': [
    physics('pc-kinetic', 'class/energy/Lesson-1/Kinetic-Energy', 'intermediate', 8, ['Kinetic energy'], 'Kinetic Energy', 'The energy of moving objects.', 'Kinetic Energy'),
    video('0efXaBr_JcU', "Newton's Second Law", 'FuseSchool', 'beginner', 5, ["Newton's second law", 'Mass and weight'], 'F = ma explained with simple examples.'),
    video('xzA6IBWUEDE', "Newton's Second Law: F = ma", 'Professor Dave Explains', 'intermediate', 4, ["Newton's second law", 'Resultant force with friction'], 'A short, clear explanation of F = ma.'),
    video('Ee6CHn0MRKE', 'Force, Mass and Acceleration', 'The Organic Chemistry Tutor', 'advanced', 19, ['Resultant force with friction', 'Acceleration', 'Distance while accelerating'], 'Many worked problems, including friction.'),
    mif('mif-speed', 'measure/speed-velocity.html', 'beginner', 6, ['Speed', 'Acceleration'], 'Speed and Velocity', 'The difference between speed and velocity.'),
    mif('mif-weight', 'measure/weight-mass.html', 'beginner', 6, ['Mass and weight'], 'Weight or Mass?', 'Why mass and weight are not the same.', 'Weight'),
    physics('pc-newton2', 'class/newtlaws/Lesson-3/Newton-s-Second-Law', 'intermediate', 10, ["Newton's second law", 'Resultant force with friction'], "Newton's Second Law", 'A full lesson on force and acceleration.', "Newton's Second Law"),
    phet('forces-and-motion-basics', 'beginner', ["Newton's second law", 'Resultant force with friction'], 'Forces and Motion: Basics (simulation)', 'Push objects, add friction and watch what happens.'),
  ],
  Electricity: [
    video('8Z0jhQeYDUE', 'Series and Parallel Circuits', 'FuseSchool', 'beginner', 5, ['Resistors in series', 'Resistors in parallel'], 'How the two types of circuit differ.'),
    video('_rSHqvjDksg', "Ohm's Law", 'The Organic Chemistry Tutor', 'intermediate', 14, ["Ohm's law", 'Electrical power'], 'V = IR with worked examples.'),
    video('dEuBykX5_B4', 'Resistors in Series and Parallel', 'The Organic Chemistry Tutor', 'advanced', 11, ['Resistors in parallel', 'Series and parallel circuits'], 'Finding the total resistance of mixed circuits.'),
    mif('mif-electricity', 'physics/electricity.html', 'beginner', 8, ["Ohm's law", 'Electrical power', 'Cost of electrical energy'], 'Electricity', 'Current, voltage and power in simple words.'),
    physics('pc-ohm', 'class/circuits/Lesson-3/Ohm-s-Law', 'intermediate', 10, ["Ohm's law"], "Ohm's Law Lesson", 'Voltage, current and resistance.', 'Electric Circuits'),
    physics('pc-combination', 'class/circuits/Lesson-4/Combination-Circuits', 'advanced', 12, ['Series and parallel circuits'], 'Combination Circuits', 'Circuits with both series and parallel parts.', 'Combination Circuits'),
    phet('circuit-construction-kit-dc', 'beginner', ['Resistors in series', 'Resistors in parallel', 'Series and parallel circuits'], 'Circuit Construction Kit (simulation)', 'Build circuits and measure them.'),
    phet('ohms-law', 'intermediate', ["Ohm's law"], "Ohm's Law (simulation)", 'Change voltage and resistance and see the current.'),
  ],
  'Light & Sound': [
    video('BL2MtP7j-xk', 'Wave Behaviour', 'FuseSchool', 'beginner', 4, ['Laws of reflection', 'Echoes'], 'How waves reflect and behave.'),
    video('s9wZkP64rAc', 'Sound Waves and Hearing', 'Cognito', 'intermediate', 5, ['Speed of light and sound', 'Echoes'], 'How sound travels and is heard.'),
    mif('mif-waves', 'physics/waves-introduction.html', 'beginner', 10, ['Wave speed', 'Period and wavelength'], 'Introduction to Waves', 'Wavelength, frequency and period.'),
    physics('pc-wave-eq', 'class/waves/Lesson-2/The-Wave-Equation', 'intermediate', 10, ['Wave speed', 'Period and wavelength'], 'The Wave Equation', 'How speed, frequency and wavelength connect.', 'Wave Equation'),
    physics('pc-reflection', 'class/refln/Lesson-1/The-Law-of-Reflection', 'intermediate', 8, ['Laws of reflection', 'Incident and reflected rays', 'Images in a plane mirror'], 'The Law of Reflection', 'Rays, normals and plane mirrors.', 'Law of Reflection'),
    physics('pc-sound', 'class/sound/Lesson-1/Sound-is-a-Mechanical-Wave', 'beginner', 8, ['Speed of light and sound', 'Echoes'], 'Sound is a Mechanical Wave', 'Why sound needs a material to travel.', 'Sound'),
    phet('waves-intro', 'beginner', ['Wave speed', 'Period and wavelength'], 'Waves Intro (simulation)', 'Make water, sound and light waves.'),
    phet('bending-light', 'advanced', ['Laws of reflection'], 'Bending Light (simulation)', 'Explore reflection and refraction.'),
  ],
  'Cell Structure': [
    wiki('wiki-plasmolysis', 'Plasmolysis', 'intermediate', 6, ['Plasmolysis', 'Osmosis in animal cells'], 'Plasmolysis', 'What happens to plant cells that lose water.'),
    wiki('wiki-osmosis', 'Osmosis', 'advanced', 15, ['Osmosis in animal cells'], 'Osmosis', 'How water moves through membranes.'),
    wiki('wiki-rbc', 'Red_blood_cell', 'advanced', 15, ['Red blood cell adaptation'], 'Red blood cell', 'How red blood cells are suited to their job.'),
    wiki('wiki-roothair', 'Root_hair', 'intermediate', 6, ['Root hair cells'], 'Root hair', 'How root hairs take in water and minerals.'),
    video('8IlzKri08kk', 'Introduction to Cells: The Grand Cell Tour', 'Amoeba Sisters', 'beginner', 9, ['Plant and animal cells', 'Cell membrane', 'Chloroplasts', 'Plant cell wall'], 'A friendly tour of plant and animal cells.'),
    video('6mgkoqcm6Sg', 'Cell Organelles and Structures Review', 'Amoeba Sisters', 'intermediate', 8, ['Protein synthesis', 'Golgi body', 'Lysosomes', 'Mitochondria and energy', 'Chloroplasts', 'Cell membrane', 'Making and releasing proteins', 'The nucleus', 'Mitochondria'], 'What each cell organelle does.'),
    video('jsDxw63QqK0', 'A Tour of the Cell', 'CrashCourse', 'advanced', 14, ['Making and releasing proteins', 'Golgi body', 'Mitochondria and energy'], 'A faster, deeper look at cell structures.'),
    wiki('wiki-cell-simple', 'Cell_(biology)', 'advanced', 20, [], 'Cell (biology)', 'A detailed reference article about cells.', 'Cell (biology)'),
    page('simple-cell', 'article', 'https://simple.wikipedia.org/wiki/Cell_(biology)', 'Cell (Simple English)', 'Simple English Wikipedia', 'beginner', 10, ['Plant and animal cells'], 'Cells explained in simple English.', 'Cell'),
    page('openstax-eukaryotic', 'article', 'https://openstax.org/books/concepts-biology/pages/3-3-eukaryotic-cells', 'Eukaryotic Cells (textbook chapter)', 'OpenStax, Rice University', 'intermediate', 20, ['Plant and animal cells', 'Golgi body', 'Lysosomes', 'Protein synthesis'], 'A free textbook chapter on cell structures.', 'Eukaryotic Cells'),
    page('utah-cell', 'interactive', 'https://learn.genetics.utah.edu/content/cells/insideacell/', 'Inside a Cell (interactive)', 'Genetic Science Learning Center, University of Utah', 'beginner', 10, ['Golgi body', 'Lysosomes', 'Protein synthesis', 'Mitochondria and energy', 'The nucleus', 'Mitochondria'], 'Click through the parts inside a cell.', 'Inside A Cell'),
    wikiPdf('wiki-cell-pdf', 'Cell_(biology)', 'advanced', [], 'Cell (biology), printable PDF', 'A PDF copy of the article to read offline.'),
  ],
  'Human Body Systems': [
    wiki('wiki-nephron', 'Nephron', 'advanced', 15, ['The kidney', 'Reabsorption in the kidney'], 'Nephron', 'How the filtering units of the kidney work.'),
    wiki('wiki-reflex', 'Reflex_arc', 'intermediate', 6, ['Reflex arc'], 'Reflex arc', 'The path of a reflex action.'),
    video('0JDCViWGn-0', 'Human Body Systems Overview', 'Amoeba Sisters', 'beginner', 10, [], 'An overview of the body’s organ systems.'),
    video('_vZ0lefPg_0', 'Circulatory System and Blood Through the Heart', 'Amoeba Sisters', 'intermediate', 8, ['The heart', 'Heart structure', 'Blood vessels', 'Blood components', 'Exercise'], 'The path of blood through the heart.'),
    video('1UvuBYUbFk0', 'Digestive System', 'Amoeba Sisters', 'intermediate', 9, ['Digestive enzymes', 'Absorption', 'Bile'], 'How food is broken down and absorbed.'),
    wiki('wiki-body', 'Human_body', 'beginner', 15, [], 'Human body', 'A reference article about the human body.'),
    page('openstax-digestive', 'article', 'https://openstax.org/books/concepts-biology/pages/16-2-digestive-system', 'Digestive System (textbook chapter)', 'OpenStax, Rice University', 'advanced', 25, ['Digestive enzymes', 'Absorption', 'Bile', 'Hormones'], 'A free textbook chapter on digestion.', 'Digestive System'),
    page('openstax-circulation', 'article', 'https://openstax.org/books/concepts-biology/pages/16-3-circulatory-and-respiratory-systems', 'Circulatory and Respiratory Systems (textbook chapter)', 'OpenStax, Rice University', 'advanced', 25, ['The heart', 'Blood vessels', 'Gas exchange', 'Gas exchange adaptations', 'Heart structure'], 'A free textbook chapter on blood and breathing.', 'Circulatory'),
    page('bbc-gas-exchange', 'lesson', 'https://www.bbc.co.uk/bitesize/topics/zvrrd2p', 'Respiration and Gas Exchange (lessons)', 'BBC Bitesize', 'beginner', 15, ['Gas exchange', 'Gas exchange adaptations', 'Exercise'], 'Short lessons on breathing and gas exchange.', 'gas exchange'),
  ],
  Ecosystems: [
    video('2lqhJNgn_Wg', 'Food Chains and Food Webs', 'FuseSchool', 'beginner', 3, ['Food chains', 'Producers', 'Trophic levels'], 'A short, simple introduction.'),
    video('-oVavgmveyY', 'Food Webs and Energy Pyramids', 'Amoeba Sisters', 'intermediate', 6, ['Energy in food chains', 'Energy transfer', 'Effects of losing a species', 'Trophic levels'], 'How energy moves through a food web.'),
    video('srpl5YRw-_U', 'Ecology Review', 'Amoeba Sisters', 'advanced', 17, ['Mutualism', 'Parasitism', 'Carbon cycle', 'Deforestation', 'Food chains', 'Role of decomposers'], 'Food webs, relationships and the carbon cycle.'),
    page('natgeo-foodchain', 'article', 'https://education.nationalgeographic.org/resource/food-chain/', 'Food Chain', 'National Geographic Education', 'beginner', 10, ['Food chains', 'Producers', 'Decomposers', 'Role of decomposers', 'Trophic levels'], 'Producers, consumers and decomposers.', 'Food Chain'),
    page('natgeo-ecosystem', 'article', 'https://education.nationalgeographic.org/resource/ecosystem/', 'Ecosystem', 'National Geographic Education', 'intermediate', 10, ['Abiotic factors'], 'Living and non-living parts of an ecosystem.', 'Ecosystem'),
    page('openstax-energy', 'article', 'https://openstax.org/books/concepts-biology/pages/20-1-energy-flow-through-ecosystems', 'Energy Flow through Ecosystems (textbook chapter)', 'OpenStax, Rice University', 'advanced', 20, ['Energy in food chains', 'Energy transfer', 'Biomagnification'], 'A free textbook chapter on energy flow.', 'Energy Flow'),
    wikiPdf('wiki-ecosystem-pdf', 'Ecosystem', 'advanced', [], 'Ecosystem, printable PDF', 'A PDF copy of the article to read offline.'),
  ],
  'Anuradhapura Era': [
    video('vLDTBFcqKdA', 'Engineering Marvels of Ancient Anuradhapura', 'CNA Insider (documentary)', 'intermediate', 47, ['Irrigation technology', 'Why irrigation mattered', 'Long canals', 'Kala Wewa'], 'A news channel documentary on the ancient kingdom’s engineering.'),
    unesco(200, ['Sri Maha Bodhi', 'Arrival of Buddhism'], 'Sacred City of Anuradhapura', 'About the ancient sacred city.', 'Anuradhapura'),
    wiki('wiki-anuradhapura', 'Anuradhapura_Kingdom', 'intermediate', 25, ['Order of rulers', 'End of the kingdom', 'Why irrigation mattered'], 'Anuradhapura Kingdom', 'The history of the kingdom.', 'Anuradhapura'),
    wiki('wiki-pandukabhaya', 'Pandukabhaya', 'beginner', 8, ['Founding of Anuradhapura'], 'Pandukabhaya', 'The king who developed Anuradhapura.'),
    wiki('wiki-dutugemunu', 'Dutugamunu', 'beginner', 12, ['King Dutugemunu'], 'King Dutugemunu', 'His life and work.', 'Dutugamunu'),
    wiki('wiki-mahavamsa', 'Mahavamsa', 'intermediate', 10, ['Historical sources', 'Using evidence'], 'The Mahavamsa', 'The great chronicle as a historical source.', 'Mah'),
    wiki('wiki-sigiriya', 'Sigiriya', 'beginner', 12, ['Sigiriya'], 'Sigiriya', 'Kashyapa’s rock fortress.'),
    wiki('wiki-yodha-ela', 'Yodha_Ela', 'advanced', 8, ['Long canals', 'Irrigation technology', 'Kala Wewa'], 'Yodha Ela', 'The ancient canal and its gentle slope.'),
    wikiPdf('wiki-anuradhapura-pdf', 'Anuradhapura_Kingdom', 'intermediate', [], 'Anuradhapura Kingdom, printable PDF', 'A PDF copy of the article to read offline.'),
  ],
  'Polonnaruwa Era': [
    unesco(201, ['Gal Vihara'], 'Ancient City of Polonnaruwa', 'About the ancient city and its monuments.', 'Polonnaruwa'),
    wiki('wiki-polonnaruwa', 'Kingdom_of_Polonnaruwa', 'intermediate', 20, ['Order of events', 'Decline', 'Moving south-west', 'River crossings'], 'Kingdom of Polonnaruwa', 'The history of the kingdom.'),
    wiki('wiki-parakramabahu', 'Parakramabahu_I', 'intermediate', 20, ["Parakramabahu I's reign", 'Unifying the island', 'Water policy', 'Reforming the Sangha'], 'King Parakramabahu I', 'His reign and achievements.', 'Parakramabahu'),
    wiki('wiki-vijayabahu', 'Vijayabahu_I', 'beginner', 8, ['Freeing Rajarata'], 'King Vijayabahu I', 'The king who defeated the Cholas.', 'Vijayabahu'),
    wiki('wiki-samudra', 'Parakrama_Samudra', 'beginner', 6, ['Parakrama Samudra', 'Irrigation and the economy'], 'Parakrama Samudra', 'The great reservoir.'),
    wiki('wiki-galvihara', 'Gal_Vihara', 'beginner', 8, ['Gal Vihara'], 'Gal Vihara', 'The rock-carved Buddha statues.'),
    wikiPdf('wiki-polonnaruwa-pdf', 'Kingdom_of_Polonnaruwa', 'intermediate', [], 'Kingdom of Polonnaruwa, printable PDF', 'A PDF copy of the article to read offline.'),
  ],
  'Portuguese & Dutch Period': [
    wiki('wiki-portuguese', 'Portuguese_Ceylon', 'intermediate', 20, ['Portuguese arrival', 'Spice trade', 'Gift of Kotte', 'Coastal control', 'End of Portuguese rule'], 'Portuguese Ceylon', 'Portuguese rule on the island.'),
    wiki('wiki-dutch', 'Dutch_Ceylon', 'intermediate', 18, ['The VOC', 'Dutch law', 'Cinnamon plantations', 'Result of the alliance', 'Kandy–Dutch treaty'], 'Dutch Ceylon', 'Dutch rule on the island.'),
    wiki('wiki-kandy', 'Kingdom_of_Kandy', 'advanced', 20, ['Why Kandy sought help', 'Battle of Danture', 'Kandy–Dutch treaty'], 'Kingdom of Kandy', 'How Kandy dealt with the Europeans.'),
    unesco(451, ['Dutch heritage'], 'Old Town of Galle and its Fortifications', 'The fort town built under European rule.', 'Galle'),
    wikiPdf('wiki-portuguese-pdf', 'Portuguese_Ceylon', 'intermediate', [], 'Portuguese Ceylon, printable PDF', 'A PDF copy of the article to read offline.'),
  ],
  'British Period': [
    wiki('wiki-british', 'British_Ceylon', 'intermediate', 20, ['Plantation economy', 'Roads and railways', 'Coffee to tea', 'Tea pioneer', 'Order of events'], 'British Ceylon', 'British rule on the island.'),
    wiki('wiki-convention', 'Kandyan_Convention', 'beginner', 10, ['Kandyan Convention', 'Last king of Kandy'], 'Kandyan Convention', 'The 1815 agreement.'),
    wiki('wiki-colebrooke', 'Colebrooke%E2%80%93Cameron_Commission', 'intermediate', 10, ['Colebrooke–Cameron reforms'], 'Colebrooke–Cameron Commission', 'The reforms of the 1830s.', 'Colebrooke'),
    wiki('wiki-donoughmore', 'Donoughmore_Commission', 'advanced', 10, ['Universal franchise', 'Importance of the 1931 vote'], 'Donoughmore Commission', 'The commission behind the 1931 constitution.', 'Donoughmore'),
    wiki('wiki-matale', 'Matale_rebellion', 'intermediate', 8, ['1848 rebellion'], 'Matale Rebellion (1848)', 'Causes and events of the 1848 rebellion.', 'Matale rebellion'),
    wiki('wiki-independence', 'Sri_Lankan_independence_movement', 'advanced', 20, ['Independence', 'First Prime Minister'], 'Independence Movement', 'The road to independence in 1948.', 'independence'),
    wikiPdf('wiki-british-pdf', 'British_Ceylon', 'intermediate', [], 'British Ceylon, printable PDF', 'A PDF copy of the article to read offline.'),
  ],
};

// Official school textbooks, useful for every sub-topic.
const shared = [
  page('lk-textbooks', 'pdf', 'http://www.edupub.gov.lk/BooksDownload.php', 'Official School Textbooks (PDF)', 'Educational Publications Department, Sri Lanka', ALL, 20, [], 'Choose your language and Grade 10 or 11, then download your subject’s textbook.', 'Educational Publications'),
];

const resourcesFor = (subtopicName) => [...(catalog[subtopicName] || []), ...(catalog[subtopicName] ? shared : [])];

module.exports = { catalog, shared, resourcesFor, ALL };
