import { ArrowRight, Leaf, RotateCcw, Package } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import AnimatedSection from './AnimatedSection';
import bolsasDuo from '@/assets/bolsas-multiples.webp';

const ProductOverview = () => {
  return (
    <section id="productos" className="py-12 md:py-16 lg:py-24">
      <div className="container mx-auto px-6">
        <AnimatedSection>
          <div className="text-center mb-12">
            <span className="tag-outline mb-4 inline-block">Nuestro Producto</span>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-display font-semibold">
              Bolsas courier <span className="text-primary">compostables</span>
            </h2>
            <p className="text-lg text-muted-foreground mt-4 max-w-2xl mx-auto">
              Compostables en casa, con doble cinta adhesiva para un segundo uso. Se compostan en 180 días en tu jardín.
            </p>
          </div>
        </AnimatedSection>

        <AnimatedSection delay={200}>
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Product Image */}
            <div className="aspect-square flex items-center justify-center">
              <img
                src={bolsasDuo}
                alt="Bolsas courier compostables Orbita Bags - packaging sustentable para ecommerce en Chile"
                className="w-full h-full object-contain hover-scale"
                loading="lazy"
                decoding="async"
                width={580}
                height={536}
              />
            </div>

            {/* Product Info */}
            <div className="space-y-8">
              <div>
                <h3 className="text-3xl md:text-4xl font-display font-bold text-foreground">
                  Bolsa Compostable Premium
                </h3>
                <p className="text-2xl text-primary font-semibold mt-2">
                  Desde $100 CLP / unidad
                </p>
              </div>

              <p className="text-lg text-muted-foreground leading-relaxed">
                Packaging diseñado bajo principios de economía circular: une resistencia, calidad 
                y compostabilidad en una sola bolsa pensada para reutilizarse. Mejor experiencia 
                post-venta y menor impacto ambiental.
              </p>

              {/* Features - flip cards */}
              <div className="grid grid-cols-3 gap-4 [perspective:1000px]">
                {[
                  { icon: Leaf, label: 'Compostable en casa', iconColor: 'text-primary', back: 'bg-primary text-primary-foreground', anchor: 'beneficio-compostable' },
                  { icon: RotateCcw, label: 'Doble sello', iconColor: 'text-sky', back: 'bg-sky text-white', anchor: 'beneficio-doble-sello' },
                  { icon: Package, label: 'Alta resistencia', iconColor: 'text-forest', back: 'bg-forest text-white', anchor: 'beneficio-resistencia' },
                ].map(({ icon: Icon, label, iconColor, back, anchor }) => (
                  <a
                    key={label}
                    href={`#${anchor}`}
                    onClick={(e) => {
                      e.preventDefault();
                      const section = document.getElementById('beneficios');
                      const target = document.getElementById(anchor);
                      section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      if (target) {
                        target.classList.add('is-highlighted');
                        setTimeout(() => target.classList.remove('is-highlighted'), 2200);
                      }
                    }}
                    className="group relative h-32 [transform-style:preserve-3d] transition-transform duration-500 hover:[transform:rotateY(180deg)] focus:[transform:rotateY(180deg)] outline-none cursor-pointer"
                  >
                    <div className="absolute inset-0 bg-card rounded-xl p-4 flex flex-col items-center justify-center border border-border shadow-sm [backface-visibility:hidden]">
                      <Icon className={`w-8 h-8 ${iconColor} mb-2`} />
                      <span className="text-sm text-foreground font-medium text-center">{label}</span>
                    </div>
                    <div className={`absolute inset-0 ${back} rounded-xl p-4 flex flex-col items-center justify-center shadow-sm [transform:rotateY(180deg)] [backface-visibility:hidden]`}>
                      <span className="text-sm font-semibold text-center mb-1">{label}</span>
                      <span className="text-xs opacity-90 inline-flex items-center gap-1">
                        Ver más <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </a>
                ))}
              </div>

              {/* CTA */}
              <Link to="/tienda" className="mt-4 inline-block" onClick={() => window.scrollTo({ top: 0 })}>
                <Button size="lg" className="rounded-full px-8 btn-lift group w-full sm:w-auto">
                  Ver tamaños y precios
                  <ArrowRight className="ml-2 w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>
            </div>
          </div>
        </AnimatedSection>
      </div>
    </section>
  );
};

export default ProductOverview;
