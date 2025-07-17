window.onload = (function () {
    init(true);

    var maxScroll = 0;
    function getScroll() {
        maxScroll = Math.max(maxScroll, document.documentElement.scrollTop);
        document.documentElement.style.setProperty("--max-scroll", maxScroll);
    };
    function resetAnimate() { // js does not participate calc. COMPLETELY.
        var columns = document.querySelector("main .columns");
        columns.style.setProperty("--window-height", window.innerHeight);
        columns.style.setProperty("--col-offset", columns.offsetTop);
        var cols = columns.querySelectorAll(".col");
        var colNum = cols.length;
        columns.style.setProperty("--col-height", columns.clientHeight / colNum);
        for (let i = 0; i < colNum; i++) {
            cols[i].style.setProperty("--col-n", i);
        }
    };
    getScroll();
    resetAnimate();
    document.addEventListener("scroll", getScroll);
    document.addEventListener("resize", resetAnimate);
});