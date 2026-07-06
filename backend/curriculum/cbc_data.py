# Representative CBC structure for Grades 4-7 across six learning areas.
# Strand names follow KICD design organisation; verify the full set against
# official KICD curriculum designs before production use.
#
# Shape: { area_code: { grade_level: { strand: { sub_strand: [outcomes] } } } }

MATH = {
    4: {
        "Numbers": {
            "Whole Numbers": ["Read and write numbers up to 10000", "Order whole numbers"],
            "Addition": ["Add whole numbers up to 4 digits"],
            "Subtraction": ["Subtract whole numbers up to 4 digits"],
            "Multiplication": ["Multiply by 1- and 2-digit numbers"],
            "Division": ["Divide by 1-digit numbers"],
            "Fractions": ["Identify and compare fractions"],
            "Decimals": ["Read and write decimals to one place"],
        },
        "Measurement": {
            "Length": ["Measure and convert metres and centimetres"],
            "Area": ["Estimate and calculate area of squares and rectangles"],
            "Volume and Capacity": ["Measure capacity in litres and millilitres"],
            "Mass": ["Measure mass in kilograms and grams"],
            "Time": ["Tell and record time"],
            "Money": ["Carry out money transactions"],
        },
        "Geometry": {
            "Lines": ["Draw and identify lines"],
            "Angles": ["Identify angles in the environment"],
        },
        "Data Handling": {
            "Pictographs": ["Read and interpret pictographs"],
        },
    },
    5: {
        "Numbers": {
            "Whole Numbers": ["Read and write numbers up to 1000000"],
            "Addition": ["Add whole numbers with regrouping"],
            "Subtraction": ["Subtract whole numbers with regrouping"],
            "Multiplication": ["Multiply by 2- and 3-digit numbers"],
            "Division": ["Divide by 2-digit numbers"],
            "Fractions": ["Add and subtract fractions"],
            "Decimals": ["Add and subtract decimals"],
            "Percentage": ["Relate fractions to percentages"],
        },
        "Measurement": {
            "Length": ["Convert units of length"],
            "Area": ["Calculate area of combined shapes"],
            "Volume and Capacity": ["Relate volume and capacity"],
            "Mass": ["Convert units of mass"],
            "Time": ["Solve problems involving time"],
            "Money": ["Prepare and interpret budgets"],
        },
        "Geometry": {
            "Lines": ["Construct parallel and perpendicular lines"],
            "Angles": ["Measure and draw angles"],
            "3D Objects": ["Identify properties of 3D objects"],
        },
        "Data Handling": {
            "Bar Graphs": ["Draw and interpret bar graphs"],
        },
    },
    6: {
        "Numbers": {
            "Whole Numbers": ["Work with place value to millions"],
            "Operations": ["Apply order of operations"],
            "Fractions": ["Multiply and divide fractions"],
            "Decimals": ["Multiply and divide decimals"],
            "Percentage": ["Calculate percentage of quantities"],
        },
        "Measurement": {
            "Length": ["Solve problems involving length"],
            "Area": ["Calculate area of triangles and circles"],
            "Volume and Capacity": ["Calculate volume of cuboids"],
            "Mass": ["Solve problems involving mass"],
            "Time": ["Interpret travel timetables"],
            "Money": ["Calculate profit and loss"],
            "Speed": ["Relate distance, time and speed"],
        },
        "Geometry": {
            "Angles": ["Calculate angles on a straight line"],
            "Geometrical Constructions": ["Construct triangles"],
            "3D Objects": ["Draw nets of 3D objects"],
        },
        "Data Handling": {
            "Graphs": ["Draw and interpret line graphs"],
        },
    },
    7: {
        "Numbers": {
            "Whole Numbers": ["Apply place value to billions"],
            "Factors": ["Express numbers as products of factors"],
            "Fractions": ["Carry out operations on fractions"],
            "Decimals": ["Carry out operations on decimals"],
            "Squares and Square Roots": ["Determine squares and square roots"],
        },
        "Algebra": {
            "Algebraic Expressions": ["Form and simplify algebraic expressions"],
            "Linear Equations": ["Solve linear equations in one unknown"],
        },
        "Measurements": {
            "Pythagorean Relationship": ["Apply the Pythagorean relationship"],
            "Length": ["Convert and apply units of length"],
            "Area": ["Calculate area of plane figures"],
            "Volume and Capacity": ["Calculate volume of solids"],
            "Mass Weight and Density": ["Relate mass, weight and density"],
            "Time Distance and Speed": ["Solve problems on time, distance and speed"],
            "Money": ["Work out profit, loss and discount"],
            "Temperature": ["Measure and convert temperature"],
        },
        "Geometry": {
            "Angles": ["Solve problems involving angles"],
            "Geometrical Constructions": ["Construct geometrical figures"],
        },
        "Data Handling and Probability": {
            "Data Handling": ["Collect, organise and represent data"],
            "Probability": ["Determine probability of single events"],
        },
    },
}

ENGLISH = {
    g: {
        "Listening and Speaking": {
            "Pronunciation and Vocabulary": ["Pronounce target sounds and use new vocabulary"],
            "Oral Presentation": ["Make clear oral presentations"],
        },
        "Reading": {
            "Intensive Reading": ["Read texts for detailed comprehension"],
            "Extensive Reading": ["Read varied texts for enjoyment"],
            "Comprehension": ["Answer questions from texts"],
        },
        "Grammar": {
            "Parts of Speech": ["Use parts of speech correctly"],
            "Sentence Structure": ["Construct grammatically correct sentences"],
            "Tenses": ["Use tenses appropriately"],
        },
        "Writing": {
            "Guided Writing": ["Write guided compositions"],
            "Spelling and Mechanics": ["Apply spelling and punctuation rules"],
        },
    }
    for g in (4, 5, 6, 7)
}

KISWAHILI = {
    g: {
        "Kusikiliza na Kuzungumza": {
            "Matamshi": ["Kutamka sauti lengwa kwa usahihi"],
            "Mazungumzo": ["Kushiriki katika mazungumzo"],
        },
        "Kusoma": {
            "Ufahamu": ["Kusoma kwa ufahamu"],
            "Kusoma kwa Mapana": ["Kusoma matini mbalimbali"],
        },
        "Kuandika": {
            "Insha": ["Kuandika insha za kuelekezwa"],
            "Hati": ["Kuandika kwa hati nadhifu"],
        },
        "Sarufi": {
            "Ngeli": ["Kutumia ngeli kwa usahihi"],
            "Aina za Maneno": ["Kutambua aina za maneno"],
        },
    }
    for g in (4, 5, 6, 7)
}

SCIENCE = {
    g: {
        "Living Things and Their Environment": {
            "Plants": ["Describe parts and functions of plants"],
            "Animals": ["Classify animals in the environment"],
            "Human Body": ["Describe human body systems"],
        },
        "Matter": {
            "States of Matter": ["Describe states of matter"],
            "Mixtures": ["Separate simple mixtures"],
        },
        "Energy": {
            "Light": ["Investigate properties of light"],
            "Electricity": ["Make simple electric circuits"],
            "Heat": ["Investigate sources and effects of heat"],
        },
        "Digital Technology": {
            "Digital Devices": ["Use digital devices responsibly"],
        },
    }
    for g in (4, 5, 6, 7)
}

SOCIAL = {
    g: {
        "Natural and Built Environments": {
            "Maps and Map Work": ["Read and interpret maps"],
            "Physical Features": ["Identify physical features of Kenya"],
        },
        "People and Population": {
            "Population": ["Describe population distribution"],
            "Communities": ["Describe Kenyan communities"],
        },
        "Governance and Citizenship": {
            "National Values": ["Demonstrate national values"],
            "Human Rights": ["Describe rights and responsibilities"],
        },
        "Resources and Economic Activities": {
            "Economic Activities": ["Describe economic activities in Kenya"],
        },
    }
    for g in (4, 5, 6, 7)
}

CREATIVE = {
    g: {
        "Visual Arts": {
            "Drawing": ["Create drawings from observation"],
            "Craft": ["Make functional craft items"],
        },
        "Music": {
            "Performance": ["Perform songs accurately"],
            "Notation": ["Read and write simple notation"],
        },
        "Movement and Dance": {
            "Dance": ["Perform dances expressively"],
        },
    }
    for g in (4, 5, 6, 7)
}

CURRICULUM = {
    "MATH": MATH,
    "ENG": ENGLISH,
    "KIS": KISWAHILI,
    "SCI": SCIENCE,
    "SST": SOCIAL,
    "ART": CREATIVE,
}
