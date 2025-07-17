$(document).ready(function (){
    // define some easings:
    var easeInQuad = (function (p) { // base
        return p * p;
    });
    $.easing["easeInQuad"] = easeInQuad;
    $.easing["easeOutQuad"] = (function (p) {
        return 1 - easeInQuad(1 - p);
    });

    var imagePos = [[284, 130], // smile
                [282, 134],  // laugh 
                [286, 132],  // question
                [284, 138],  // bad laugh
                [284, 138],  // bad smile
                [291, 136]];  // happy
    var imageBox = $(".images");
    var images = $(".images .face");

    for (let i = 0; i < imagePos.length; i++) {
        let image = images.eq(i);
        image.css({"left" : imagePos[i][0] + "px", 
                "top" : imagePos[i][1] + "px"});
    }
    
    var current = 0;
    var last = current;
    images.eq(current).show();
    
    imageBox.click(function (){
        last = current;
        current = Math.floor(Math.random() * 6);
        if (last == current) {
            current = (current + Math.floor(Math.random() * 5 + 1)) % 6
        } // no repeat

        images.eq(last).fadeOut(580);
        images.eq(current).fadeIn(580);
        imageBox.animate({scale : "1.01"}, 200, "easeOutQuad")
                    .animate({scale : "1"}, 200, "easeInQuad");
    });
});