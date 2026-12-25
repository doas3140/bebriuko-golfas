import math,numpy as np
S='./'
def lks(la,lo):  # EPSG:3346
  a=6378137.0;f=1/298.257222101;k=.9998;n=f/(2-f);e=math.sqrt(f*(2-f))
  A=a/(1+n)*(1+n*n/4+n**4/64)
  al=[n/2-2*n*n/3+5*n**3/16,13*n*n/48-3*n**3/5,61*n**3/240]
  p=math.radians(la);l=math.radians(lo-24)
  t=math.sinh(math.atanh(math.sin(p))-e*math.atanh(e*math.sin(p)))
  xi=math.atan2(t,math.cos(l));eta=math.atanh(math.sin(l)/math.sqrt(1+t*t))
  E=eta+sum(al[j]*math.cos(2*(j+1)*xi)*math.sinh(2*(j+1)*eta) for j in range(3))
  N=xi+sum(al[j]*math.sin(2*(j+1)*xi)*math.cosh(2*(j+1)*eta) for j in range(3))
  return 500000+k*A*E,k*A*N
