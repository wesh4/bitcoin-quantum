/* Survivor Search core: one rule on one market, daily candles (see survivor_search.py).
   Orders are decided at the close and filled at the next open. Every trade has a stop (m x ATR) checked against the
   day's low/high; a stop the open has already passed fills at the open. Size is set at entry and never added to.
   cost is charged per side. A trade still open on the last day is closed there. Returns the number of trades. */
#include <math.h>

int sim(int n, const double *o, const double *h, const double *l, const double *c,
        const double *atr, const double *size,
        const unsigned char *entL, const unsigned char *exL,
        const unsigned char *entS, const unsigned char *exS,
        double m, int H, double cost, double *ret, double *tpnl, int *tday)
{
    int pos = 0, held = 0, nt = 0, armL = 1, armS = 1, pexit = 0, penter = 0;
    double sz = 0, stop = 0, ref = 0, tm = 1;
    ret[0] = 0;
    for (int t = 1; t < n; t++) {
        double r = 0;
        if (pexit && pos) {                                          /* exit at the open */
            double x = pos * sz * (o[t] / ref - 1) - sz * cost;
            r += x; tm *= 1 + x; tpnl[nt] = tm - 1; tday[nt++] = t; pos = 0;
        }
        if (penter && !pos && atr[t - 1] > 0 && size[t - 1] > 0) {   /* enter at the open */
            pos = penter; sz = size[t - 1]; ref = o[t]; held = 0;
            stop = o[t] - pos * m * atr[t - 1];
            r -= sz * cost; tm = 1 - sz * cost;
        }
        pexit = penter = 0;
        if (pos) {
            if (pos == 1 ? l[t] <= stop : h[t] >= stop) {           /* stopped out */
                double px = pos == 1 ? fmin(o[t], stop) : fmax(o[t], stop);
                double x = pos * sz * (px / ref - 1) - sz * cost;
                r += x; tm *= 1 + x; tpnl[nt] = tm - 1; tday[nt++] = t;
                if (pos == 1) armL = 0; else armS = 0;
                pos = 0;
            } else {                                                  /* mark to the close */
                double x = pos * sz * (c[t] / ref - 1);
                r += x; tm *= 1 + x; ref = c[t]; held++;
            }
        }
        ret[t] = r;
        if (!entL[t]) armL = 1;                                      /* a new signal is needed after a stop */
        if (!entS[t]) armS = 1;
        if (pos && ((pos == 1 ? exL[t] : exS[t]) || (H > 0 && held >= H))) pexit = 1;
        if (!pos || pexit) {
            if (entL[t] && armL && pos != 1) penter = 1;
            else if (entS[t] && armS && pos != -1) penter = -1;
        }
    }
    if (pos) { tpnl[nt] = tm - 1; tday[nt++] = n - 1; }
    return nt;
}
